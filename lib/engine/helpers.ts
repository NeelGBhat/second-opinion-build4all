import type { Bill, BillLine } from '../schema/bill';
import type { HospitalItem, MedicareRate, ReferenceSnapshot, SourceRef } from '../schema/reference';
import { classifyCode } from '../data/licensing';
import { formatMeasure, fromHptDrugUnit, parseDosage, type Measure } from '../data/units';
import type { CheckSummary, EngineConfig, Finding, MessageRef, Param, ReceiptValue, ReferenceCitation, RuleId, Unchecked, UncheckedReason } from './types';

export type Ctx = { bill: Bill; snap: ReferenceSnapshot; cfg: EngineConfig; order: Map<string, number> };
export type RuleOutput = { findings: Finding[]; unchecked: Unchecked[]; summary: CheckSummary };

export const msg = (key: string, params: Record<string, Param> = {}): MessageRef => ({ key, params });

export function sortIds(ctx: Ctx, ids: string[]): string[] {
  return [...new Set(ids)].sort((a, b) => (ctx.order.get(a) ?? 0) - (ctx.order.get(b) ?? 0));
}

export function lineValues(l: BillLine): ReceiptValue[] {
  const o = l.provenance.original ?? {};
  return [
    { label: 'field.date', value: l.service_date, kind: 'date', original: o.date ?? null },
    { label: 'field.code', value: l.code, kind: 'code', original: o.code ?? null },
    { label: 'field.description', value: l.description, kind: 'text', original: o.description ?? null },
    { label: 'field.quantity', value: l.quantity, kind: 'qty', original: o.qty ?? null },
    { label: 'field.unit', value: l.unit, kind: 'text', original: null },
    { label: 'field.unit_price', value: l.unit_price_cents, kind: 'money', original: o.unit_price ?? null },
    { label: 'field.amount', value: l.amount_cents, kind: 'money', original: o.amount ?? null },
  ];
}

export function sourceOf(snap: ReferenceSnapshot, id: string): SourceRef | undefined {
  return snap.sources.find((s) => s.id === id);
}

export function citation(snap: ReferenceSnapshot, sourceId: string, locator: string, values: ReceiptValue[]): ReferenceCitation {
  const s = sourceOf(snap, sourceId);
  return {
    source_id: sourceId, title: s?.title ?? sourceId, publisher: s?.publisher ?? 'unknown', url: s?.page_url ?? s?.download_url ?? null,
    version: s?.version ?? null, effective_start: s?.effective_start ?? null, effective_end: s?.effective_end ?? null, locator, values,
    synthetic: s?.synthetic ?? s?.family === 'SYNTHETIC_FIXTURE',
  };
}

export function uncheck(rule: RuleId, line_ids: string[], reason: UncheckedReason, variant: string | null = null, context: ReceiptValue[] = [], cit: ReferenceCitation | null = null): Unchecked {
  return { rule, variant, line_ids, reason, context, citation: cit };
}

export function findingId(rule: RuleId, variant: string | null, ids: string[]): string {
  return `${rule}${variant ? '.' + variant : ''}:${ids.join(',')}`;
}

export function summarize(rule: RuleId, eligible: string[], findings: Finding[], unchecked: Unchecked[], na: UncheckedReason | null = null): CheckSummary {
  if (na) return { rule, applicable: false, not_applicable_reason: na, eligible_lines: 0, fired: 0, passed: 0, unchecked: 0 };
  const el = new Set(eligible);
  const firedIds = new Set(findings.flatMap((f) => f.line_ids).filter((id) => el.has(id)));
  const uncIds = new Set(unchecked.flatMap((u) => u.line_ids).filter((id) => el.has(id) && !firedIds.has(id)));
  return { rule, applicable: true, not_applicable_reason: null, eligible_lines: el.size, fired: firedIds.size, unchecked: uncIds.size, passed: Math.max(0, el.size - firedIds.size - uncIds.size) };
}

export const charges = (b: Bill) => b.lines.filter((l) => l.kind === 'charge');

/**
 * Charges cancelled on the same statement by an equal-and-opposite reversal credit
 * (same code, charge code and date). Returns charge id → credit id; each credit cancels at most one charge.
 */
export function reversals(b: Bill): Map<string, string> {
  const ch = charges(b);
  const out = new Map<string, string>();
  for (const c of b.lines.filter((l) => l.kind === 'credit' && l.amount_cents !== null)) {
    const hit = ch.find((l) => !out.has(l.id) && l.code === c.code && l.charge_code === c.charge_code && l.service_date === c.service_date && l.amount_cents === -c.amount_cents!);
    if (hit) out.set(hit.id, c.id);
  }
  return out;
}

/** Charges still standing after same-statement reversals: what the patient is actually billed for. */
export function liveCharges(b: Bill) {
  const rev = reversals(b);
  return charges(b).filter((l) => !rev.has(l.id));
}

/** Facility-component, outpatient statement — required for hospital-outpatient references. */
export function facilityOutpatientReason(b: Bill): UncheckedReason | null {
  if (b.setting !== 'outpatient') return 'setting_not_outpatient';
  if (b.component !== 'facility') return 'component_not_facility';
  return null;
}

export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86_400_000);
}

export const inRange = (d: string, start: string, end: string | null) => d >= start && (end === null || d <= end);

export function lineMeasure(l: BillLine): Measure | null {
  return parseDosage(l.unit);
}

export const sameMeasure = (a: Measure | null, b: Measure | null) => !!a && !!b && a.dim === b.dim && a.qty === b.qty;

export type Resolved = { ok: true; items: HospitalItem[]; value: number; measure: Measure | null } | { ok: false; reason: UncheckedReason };

/**
 * Resolve the comparable hospital item(s) for a bill line and one price field. Abstains on any ambiguity:
 * several items with different values, inconsistent payer rows, divergent drug units, unit or modifier mismatch.
 */
export function resolveHospital(ctx: Ctx, l: BillLine, field: 'gross_cents' | 'cash_cents' | 'max_cents'): Resolved {
  const { snap, bill, cfg } = ctx;
  if (!l.code) return { ok: false, reason: 'no_code' };
  const code = l.code.trim().toUpperCase();
  if (snap.scope === 'public' && classifyCode(code) !== 'hcpcs_level2') return { ok: false, reason: 'reference_not_in_public_build' };
  let cands = snap.hospital_items.filter((i) => i.facility_id === bill.reference_facility_id && i.hcpcs === code);
  if (l.charge_code) cands = cands.filter((i) => i.cdm === l.charge_code || i.cdm.replace(/\{\d+\}$/, '') === l.charge_code);
  if (cands.length === 0) return { ok: false, reason: 'no_reference_row' };
  const mods = [...l.modifiers].map((m) => m.toUpperCase()).sort().join(' ');
  const modMatch = cands.filter((i) => i.modifiers.split(/[\s|,]+/).filter(Boolean).map((m) => m.toUpperCase()).sort().join(' ') === mods);
  if (modMatch.length === 0) return { ok: false, reason: 'modifier_mismatch' };
  cands = modMatch;
  const fieldName = field === 'gross_cents' ? 'gross' : field === 'cash_cents' ? 'cash' : 'max';
  if (cands.some((i) => i.inconsistent_fields.includes(fieldName))) return { ok: false, reason: 'ambiguous_reference' };
  const measures = cands.map((i) => fromHptDrugUnit(i.drug_unit, i.drug_unit_type));
  const mKeys = new Set(measures.map((m) => (m ? `${m.qty}${m.dim}` : 'none')));
  const vals = new Set(cands.map((i) => i[field]));
  if (mKeys.size > 1 || vals.size > 1) return { ok: false, reason: 'ambiguous_reference' };
  const value = cands[0][field];
  if (value === null) return { ok: false, reason: 'reference_value_missing' };
  const measure = measures[0];
  if (measure) {
    const lm = lineMeasure(l);
    if (!lm) return { ok: false, reason: l.unit ? 'unit_mismatch' : 'unit_unknown' };
    if (!sameMeasure(lm, measure)) return { ok: false, reason: 'unit_mismatch' };
  }
  if (!l.service_date) return { ok: false, reason: 'date_unknown' };
  const fac = snap.facilities.find((f) => f.id === bill.reference_facility_id);
  if (fac && daysBetween(l.service_date, fac.mrf_last_updated) > cfg.mrf_lookback_days) return { ok: false, reason: 'reference_date_distant' };
  if (l.unit_price_cents === null || l.quantity === null) return { ok: false, reason: 'price_missing' };
  return { ok: true, items: cands, value, measure };
}

/** Reference unit for receipts: "50 mg" from the MRF's coded "50 ME"; raw text if the code is not recognised. */
function unitText(qty: string | null, type: string | null): string | null {
  if (!qty) return null;
  const m = fromHptDrugUnit(qty, type);
  return m ? formatMeasure(m) : `${Number(qty)} ${type ?? ''}`.trim();
}

export function hospitalCitation(ctx: Ctx, items: HospitalItem[], field: 'gross_cents' | 'cash_cents' | 'max_cents', value: number): ReferenceCitation {
  const it = items[0];
  const lines = items.flatMap((i) => i.source_lines.slice(0, 1));
  const fac = ctx.snap.facilities.find((f) => f.id === it.facility_id);
  return citation(ctx.snap, it.source_id, lines.join(', '), [
    { label: 'ref.facility', value: fac?.name ?? it.facility_id, kind: 'text' },
    { label: 'ref.description', value: it.description, kind: 'text' },
    { label: 'ref.code', value: it.hcpcs, kind: 'code' },
    { label: 'ref.chargemaster', value: items.map((i) => i.cdm).join(', '), kind: 'text' },
    { label: 'ref.unit', value: unitText(it.drug_unit, it.drug_unit_type), kind: 'text' },
    { label: `ref.${field}`, value, kind: 'money' },
    { label: 'ref.file_date', value: fac?.mrf_last_updated ?? null, kind: 'date' },
  ]);
}

export function rateCitation(ctx: Ctx, r: MedicareRate): ReferenceCitation {
  return citation(ctx.snap, r.source_id, r.hcpcs, [
    { label: 'ref.code', value: r.hcpcs, kind: 'code' },
    { label: 'ref.basis', value: r.basis, kind: 'text' },
    { label: 'ref.status_indicator', value: r.status_indicator, kind: 'text' },
    { label: 'ref.medicare_payment', value: r.payment_mills, kind: 'mills' },
    { label: 'ref.billing_unit', value: r.unit, kind: 'text' },
    { label: 'ref.effective', value: `${r.effective_start} – ${r.effective_end}`, kind: 'text' },
  ]);
}

/** FNV-1a 32-bit over canonical JSON — stable across browser and server. */
export function digest(value: unknown): string {
  const s = JSON.stringify(value);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

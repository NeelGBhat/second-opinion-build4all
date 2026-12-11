/**
 * Published-price rules. Each compares one confirmed bill line with ONE unambiguous reference value and
 * never adds to the headline: R5 hospital gross charge, R6 discounted cash price, R7 negotiated maximum
 * (context only), R9 Medicare separately-paid amount (ratio, context only).
 */
import { multiplyQuantityCents } from '../../schema/money';
import { parseDosage } from '../../data/units';
import type { Finding, Unchecked } from '../types';
import {
  liveCharges, reversals, facilityOutpatientReason, findingId, hospitalCitation, inRange, lineMeasure, lineValues, msg, rateCitation, resolveHospital,
  sameMeasure, summarize, uncheck, type Ctx, type RuleOutput,
} from '../helpers';
import type { RuleId, Classification, Evidence, UncheckedReason } from '../types';

type Spec = { rule: RuleId; field: 'gross_cents' | 'cash_cents' | 'max_cents'; classification: Classification; evidence: Evidence; base: string; withAmount: boolean };

function hospitalRule(ctx: Ctx, spec: Spec, na: UncheckedReason | null, lineGate?: () => UncheckedReason | null): RuleOutput {
  if (na) return { findings: [], unchecked: [], summary: summarize(spec.rule, [], [], [], na) };
  const findings: Finding[] = [];
  const unchecked: Unchecked[] = [];
  const ch = liveCharges(ctx.bill);
  const gate = lineGate?.() ?? null;
  for (const l of ch) {
    if (gate) { unchecked.push(uncheck(spec.rule, [l.id], gate)); continue; }
    const r = resolveHospital(ctx, l, spec.field);
    if (!r.ok) { unchecked.push(uncheck(spec.rule, [l.id], r.reason)); continue; }
    const unit = l.unit_price_cents!;
    if (unit * 100 <= r.value * (100 + ctx.cfg.price_tolerance_pct)) continue;
    const perUnit = unit - r.value;
    const amount = spec.withAmount ? multiplyQuantityCents(l.quantity!, perUnit) : null;
    const params = { description: l.description, date: l.service_date, qty: l.quantity, unit_price: unit, reference: r.value, per_unit: perUnit, diff: amount };
    findings.push({
      id: findingId(spec.rule, null, [l.id]), rule: spec.rule, variant: null, line_ids: [l.id], classification: spec.classification, evidence: spec.evidence,
      priority: spec.rule === 'R7' ? 3 : 2, discrepancy_by_line: { [l.id]: amount }, amount_cents: amount, counts_toward_headline: false,
      title: msg(`${spec.base}.title`, params), explanation: msg(`${spec.base}.explain`, params), question: msg(`${spec.base}.question`, params),
      notes: [msg(`${spec.base}.note.basis`), msg('price.note.dated_reference', { file_date: ctx.snap.facilities.find((f) => f.id === ctx.bill.reference_facility_id)?.mrf_last_updated ?? null })],
      receipt: { bill: [{ line_id: l.id, values: lineValues(l) }], reference: hospitalCitation(ctx, r.items, spec.field, r.value), method: msg(`${spec.base}.method`), equation: msg(`${spec.base}.equation`, params) },
    });
  }
  return { findings, unchecked, summary: summarize(spec.rule, ch.map((l) => l.id), findings, unchecked) };
}

function hospitalNa(ctx: Ctx): UncheckedReason | null {
  const fo = facilityOutpatientReason(ctx.bill);
  if (fo) return fo;
  if (!ctx.bill.reference_facility_id || !ctx.snap.facilities.some((f) => f.id === ctx.bill.reference_facility_id)) return 'facility_not_matched';
  return null;
}

export function r5(ctx: Ctx): RuleOutput {
  return hospitalRule(ctx, { rule: 'R5', field: 'gross_cents', classification: 'price_benchmark', evidence: 'moderate', base: 'r5', withAmount: true }, hospitalNa(ctx));
}

export function r6(ctx: Ctx): RuleOutput {
  const b = ctx.bill;
  const na = hospitalNa(ctx) ?? (b.payer === 'self_pay' && b.self_pay_confirmed ? null : 'not_self_pay');
  // Discounts that cannot be allocated to lines make a per-line cash-price figure unreliable: itemized adjustments,
  // credits that are not same-statement reversals, a printed adjustments total, or a balance below charges with no
  // adjustments printed at all (an account-level discount may be hiding there).
  const reversalCredits = new Set(reversals(b).values());
  const { total_charges_cents: tc, adjustments_cents: adj, payments_cents: pay, balance_due_cents: bal } = b.totals;
  const hasAdjLines = b.lines.some((l) => l.kind === 'adjustment');
  const hasDiscounts = hasAdjLines || b.lines.some((l) => l.kind === 'credit' && !reversalCredits.has(l.id)) || (adj ?? 0) !== 0
    || (adj === null && !hasAdjLines && tc !== null && bal !== null && bal < tc + (pay ?? 0));
  return hospitalRule(ctx, { rule: 'R6', field: 'cash_cents', classification: 'cash_price_question', evidence: 'moderate', base: 'r6', withAmount: true }, na,
    () => (hasDiscounts ? 'discounts_not_allocable' : null));
}

export function r7(ctx: Ctx): RuleOutput {
  const na = hospitalNa(ctx) ?? (ctx.bill.payer === 'insured' ? null : 'not_insured');
  return hospitalRule(ctx, { rule: 'R7', field: 'max_cents', classification: 'negotiated_context', evidence: 'weak', base: 'r7', withAmount: false }, na);
}

export function r9(ctx: Ctx): RuleOutput {
  const na = facilityOutpatientReason(ctx.bill);
  if (na) return { findings: [], unchecked: [], summary: summarize('R9', [], [], [], na) };
  const findings: Finding[] = [];
  const unchecked: Unchecked[] = [];
  const ch = liveCharges(ctx.bill);
  for (const l of ch) {
    if (!l.code) { unchecked.push(uncheck('R9', [l.id], 'no_code')); continue; }
    const code = l.code.toUpperCase();
    const rates = ctx.snap.medicare_rates.filter((r) => r.hcpcs === code);
    const rate = rates.find((r) => r.basis === 'OPPS') ?? rates[0];
    if (!rate) { unchecked.push(uncheck('R9', [l.id], 'no_medicare_rate')); continue; }
    const cit = rateCitation(ctx, rate);
    const context = [
      { label: 'ref.medicare_payment', value: rate.payment_mills, kind: 'mills' as const },
      { label: 'ref.billing_unit', value: rate.unit, kind: 'text' as const },
      { label: 'ref.basis', value: rate.basis, kind: 'text' as const },
    ];
    if (rate.separately_payable === null) { unchecked.push(uncheck('R9', [l.id], 'packaging_unknown', null, context, cit)); continue; }
    if (rate.separately_payable === false || rate.payment_mills === 0) { unchecked.push(uncheck('R9', [l.id], 'packaged', null, context, cit)); continue; }
    if (!l.service_date) { unchecked.push(uncheck('R9', [l.id], 'date_unknown')); continue; }
    if (!inRange(l.service_date, rate.effective_start, rate.effective_end)) { unchecked.push(uncheck('R9', [l.id], 'reference_not_effective', null, context, cit)); continue; }
    if (rate.component === 'drug' && !sameMeasure(lineMeasure(l), parseDosage(rate.unit))) { unchecked.push(uncheck('R9', [l.id], l.unit ? 'unit_mismatch' : 'unit_unknown', null, context, cit)); continue; }
    if (l.unit_price_cents === null) { unchecked.push(uncheck('R9', [l.id], 'price_missing')); continue; }
    const ratio = Math.round(((l.unit_price_cents * 10) / rate.payment_mills) * 100) / 100;
    if (ratio <= ctx.cfg.r9_ratio_threshold) continue;
    const params = { description: l.description, unit_price: l.unit_price_cents, medicare_mills: rate.payment_mills, unit: rate.unit, ratio, threshold: ctx.cfg.r9_ratio_threshold, basis: rate.basis };
    findings.push({
      id: findingId('R9', null, [l.id]), rule: 'R9', variant: null, line_ids: [l.id], classification: 'medicare_benchmark', evidence: 'weak', priority: 3,
      discrepancy_by_line: { [l.id]: null }, amount_cents: null, counts_toward_headline: false,
      title: msg('r9.title', params), explanation: msg('r9.explain', params), question: msg('r9.question', params),
      notes: [msg('r9.note.national_benchmark'), msg('r9.note.threshold_heuristic', { threshold: ctx.cfg.r9_ratio_threshold })],
      receipt: { bill: [{ line_id: l.id, values: lineValues(l) }], reference: cit, method: msg('r9.method', { threshold: ctx.cfg.r9_ratio_threshold }), equation: msg('r9.equation', params) },
    });
  }
  return { findings, unchecked, summary: summarize('R9', ch.map((l) => l.id), findings, unchecked) };
}

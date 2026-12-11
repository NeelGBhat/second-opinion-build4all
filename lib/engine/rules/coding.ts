/**
 * Medicare NCCI coding questions. These are Medicare edits: never presented as binding on a commercial or
 * self-pay bill, never given a dollar figure. R2 = outpatient hospital MUE, R3 = hospital outpatient PTP.
 */
import { parseDosage } from '../../data/units';
import { classifyCode } from '../../data/licensing';
import type { BillLine } from '../../schema/bill';
import type { Finding, Unchecked } from '../types';
import { liveCharges, citation, facilityOutpatientReason, findingId, inRange, lineMeasure, lineValues, msg, sameMeasure, sortIds, summarize, uncheck, type Ctx, type RuleOutput } from '../helpers';

const qtyNum = (q: string) => Number(q);

export function r2(ctx: Ctx): RuleOutput {
  const na = facilityOutpatientReason(ctx.bill);
  if (na) return { findings: [], unchecked: [], summary: summarize('R2', [], [], [], na) };
  const findings: Finding[] = [];
  const unchecked: Unchecked[] = [];
  const ch = liveCharges(ctx.bill);
  const ok: { l: BillLine; code: string }[] = [];
  for (const l of ch) {
    if (!l.code) { unchecked.push(uncheck('R2', [l.id], 'no_code')); continue; }
    const code = l.code.toUpperCase();
    const row = ctx.snap.mue.find((m) => m.hcpcs === code);
    if (!row) {
      unchecked.push(uncheck('R2', [l.id], ctx.snap.scope === 'public' && classifyCode(code) !== 'hcpcs_level2' ? 'reference_not_in_public_build' : 'no_mue'));
      continue;
    }
    if (!l.service_date) { unchecked.push(uncheck('R2', [l.id], 'date_unknown')); continue; }
    if (!inRange(l.service_date, row.effective_start, row.effective_end)) { unchecked.push(uncheck('R2', [l.id], 'reference_not_effective')); continue; }
    if (l.quantity === null) { unchecked.push(uncheck('R2', [l.id], 'units_unknown')); continue; }
    // Drug codes: the bill quantity must be in the HCPCS billing unit (taken from the Medicare drug file), else abstain.
    const drugRate = ctx.snap.medicare_rates.find((r) => r.hcpcs === code && r.component === 'drug');
    if (drugRate && !sameMeasure(lineMeasure(l), parseDosage(drugRate.unit))) { unchecked.push(uncheck('R2', [l.id], l.unit ? 'unit_mismatch' : 'units_unknown')); continue; }
    ok.push({ l, code });
  }
  const groups = new Map<string, BillLine[]>();
  for (const { l, code } of ok) {
    const row = ctx.snap.mue.find((m) => m.hcpcs === code)!;
    const key = row.mai === 1 ? `${code}|line|${l.id}` : `${code}|dos|${l.service_date}`;
    groups.set(key, [...(groups.get(key) ?? []), l]);
  }
  for (const [key, ls] of groups) {
    const code = key.split('|')[0];
    const row = ctx.snap.mue.find((m) => m.hcpcs === code)!;
    const units = ls.reduce((s, l) => s + qtyNum(l.quantity!), 0);
    if (units <= row.mue_value) continue;
    const ids = sortIds(ctx, ls.map((l) => l.id));
    const params = { code, units, mue: row.mue_value, mai: row.mai, date: ls[0].service_date, description: ls[0].description };
    findings.push({
      id: findingId('R2', null, ids), rule: 'R2', variant: null, line_ids: ids, classification: 'unit_limit_question', evidence: row.mai === 3 ? 'weak' : 'moderate', priority: 2,
      discrepancy_by_line: Object.fromEntries(ids.map((id) => [id, null])), amount_cents: null, counts_toward_headline: false,
      title: msg('r2.title', params), explanation: msg(`r2.explain.mai${row.mai}`, params), question: msg('r2.question', params),
      notes: [msg('r2.note.not_binding'), ...(row.mai === 3 ? [msg('r2.note.mai3_clinical')] : []), ...(row.mai === 1 ? [msg('r2.note.mai1_claim_lines')] : [])],
      receipt: {
        bill: ls.map((l) => ({ line_id: l.id, values: lineValues(l) })),
        reference: citation(ctx.snap, row.source_id, code, [
          { label: 'ref.code', value: code, kind: 'code' }, { label: 'ref.mue_value', value: row.mue_value, kind: 'qty' },
          { label: 'ref.mai', value: row.mai, kind: 'text' }, { label: 'ref.rationale', value: row.rationale, kind: 'text' },
          { label: 'ref.effective', value: `${row.effective_start} – ${row.effective_end}`, kind: 'text' },
        ]),
        method: msg(`r2.method.mai${row.mai}`), equation: msg('r2.equation', params),
      },
    });
  }
  return { findings, unchecked, summary: summarize('R2', ch.map((l) => l.id), findings, unchecked) };
}

/** Modifiers that can document a distinct service for an indicator-1 PTP edit (NCCI policy manual). */
const PTP_MODIFIERS = new Set(['59', 'XE', 'XS', 'XP', 'XU', '25', '91', 'LT', 'RT', 'E1', 'E2', 'E3', 'E4', 'FA', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'TA', 'T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'LC', 'LD', 'RC', 'LM', 'RI', '24', '57', '27']);

export function r3(ctx: Ctx): RuleOutput {
  const na = facilityOutpatientReason(ctx.bill) ?? (ctx.snap.ptp.length === 0 ? 'reference_not_loaded' : null);
  if (na) return { findings: [], unchecked: [], summary: summarize('R3', [], [], [], na) };
  const findings: Finding[] = [];
  const unchecked: Unchecked[] = [];
  const ch = liveCharges(ctx.bill).filter((l) => l.code);
  for (let i = 0; i < ch.length; i++) {
    for (let j = i + 1; j < ch.length; j++) {
      const a = ch[i], b = ch[j];
      const ca = a.code!.toUpperCase(), cb = b.code!.toUpperCase();
      const edit = ctx.snap.ptp.find((p) => (p.column1 === ca && p.column2 === cb) || (p.column1 === cb && p.column2 === ca));
      if (!edit || edit.modifier_indicator === 9) continue;
      if ((a.provider_scope ?? null) !== (b.provider_scope ?? null) || (a.encounter ?? null) !== (b.encounter ?? null)) continue;
      const ids = sortIds(ctx, [a.id, b.id]);
      if (!a.service_date || !b.service_date) { unchecked.push(uncheck('R3', ids, 'date_unknown')); continue; }
      if (a.service_date !== b.service_date) continue;
      if (a.service_date < edit.effective_start || (edit.deletion_date !== null && a.service_date >= edit.deletion_date)) continue;
      const col2 = edit.column2 === ca ? a : b;
      if (edit.modifier_indicator === 1) {
        if (!a.modifiers_visible || !b.modifiers_visible) { unchecked.push(uncheck('R3', ids, 'modifier_context_unknown')); continue; }
        if (col2.modifiers.some((m) => PTP_MODIFIERS.has(m.toUpperCase()))) continue;
      }
      const params = { column1: edit.column1, column2: edit.column2, indicator: edit.modifier_indicator, date: a.service_date };
      findings.push({
        id: findingId('R3', null, ids), rule: 'R3', variant: null, line_ids: ids, classification: 'pair_question', evidence: edit.modifier_indicator === 0 ? 'moderate' : 'weak', priority: 2,
        discrepancy_by_line: Object.fromEntries(ids.map((id) => [id, null])), amount_cents: null, counts_toward_headline: false,
        title: msg('r3.title', params), explanation: msg(`r3.explain.ind${edit.modifier_indicator}`, params), question: msg('r3.question', params),
        notes: [msg('r2.note.not_binding'), msg('r3.note.statement_only')],
        receipt: {
          bill: [a, b].map((l) => ({ line_id: l.id, values: lineValues(l) })),
          reference: citation(ctx.snap, edit.source_id, `${edit.column1}/${edit.column2}`, [
            { label: 'ref.column1', value: edit.column1, kind: 'code' }, { label: 'ref.column2', value: edit.column2, kind: 'code' },
            { label: 'ref.modifier_indicator', value: edit.modifier_indicator, kind: 'text' }, { label: 'ref.effective', value: edit.effective_start, kind: 'date' },
          ]),
          method: msg('r3.method'), equation: msg('r3.equation', params),
        },
      });
    }
  }
  return { findings, unchecked, summary: summarize('R3', ch.map((l) => l.id), findings, unchecked) };
}

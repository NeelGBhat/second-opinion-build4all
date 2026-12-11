import { describe, it, expect } from 'vitest';
import { analyze, DEFAULT_CONFIG } from '@/lib/engine';
import type { AnalysisResult } from '@/lib/engine/types';
import { bill, line, testSnapshot } from './fixtures';

const snap = testSnapshot();
const fired = (r: AnalysisResult, rule: string, variant?: string) => r.findings.filter((f) => f.rule === rule && (variant === undefined || f.variant === variant));
const unchecked = (r: AnalysisResult, rule: string) => r.unchecked.filter((u) => u.rule === rule);
const check = (r: AnalysisResult, rule: string) => r.checks.find((c) => c.rule === rule)!;

describe('R4 arithmetic', () => {
  it('fires when printed amount exceeds quantity × unit price and counts toward the headline', () => {
    const r = analyze(bill([line({ id: 'L1', quantity: '2', unit_price_cents: 10233, amount_cents: 24066 })]), snap);
    const f = fired(r, 'R4', 'line');
    expect(f).toHaveLength(1);
    expect(f[0].line_ids).toEqual(['L1']);
    expect(f[0].discrepancy_by_line).toEqual({ L1: 3600 });
    expect(f[0].amount_cents).toBe(3600);
    expect(f[0].counts_toward_headline).toBe(true);
    expect(f[0].receipt.reference).toBeNull();
    expect(r.headline).toEqual({ amount_cents: 3600, line_ids: ['L1'], basis: 'line_arithmetic' });
  });

  it('reports an understatement but never adds it to the headline', () => {
    const r = analyze(bill([line({ id: 'L1', quantity: '3', unit_price_cents: 1000, amount_cents: 2000 })]), snap);
    const f = fired(r, 'R4', 'line')[0];
    expect(f.amount_cents).toBe(-1000);
    expect(f.counts_toward_headline).toBe(false);
    expect(r.headline.amount_cents).toBe(0);
  });

  it('uses exact half-up cent rounding for fractional quantities', () => {
    const ok = analyze(bill([line({ id: 'L1', quantity: '0.5', unit_price_cents: 10001, amount_cents: 5001 })]), snap);
    expect(fired(ok, 'R4')).toHaveLength(0);
    const within = analyze(bill([line({ id: 'L1', quantity: '0.5', unit_price_cents: 10001, amount_cents: 5000 })]), snap);
    expect(fired(within, 'R4')).toHaveLength(0);
    const off = analyze(bill([line({ id: 'L1', quantity: '0.5', unit_price_cents: 10001, amount_cents: 5003 })]), snap);
    expect(fired(off, 'R4')).toHaveLength(1);
  });

  it('abstains when a field is missing, and a missing reference never suppresses the arithmetic check', () => {
    const r = analyze(bill([
      line({ id: 'L1', unit_price_cents: null }),
      line({ id: 'L2', code: '99999', quantity: '2', unit_price_cents: 500, amount_cents: 1500 }),
    ]), snap);
    expect(unchecked(r, 'R4').find((u) => u.line_ids.includes('L1'))?.reason).toBe('fields_missing');
    expect(fired(r, 'R4', 'line').map((f) => f.line_ids[0])).toEqual(['L2']);
  });

  it('checks a complete subtotal separately and never adds it to the headline', () => {
    const r = analyze(bill([line({ id: 'L1', amount_cents: 1000 }), line({ id: 'L2', amount_cents: 1000 })], {
      totals: { total_charges_cents: 2500, adjustments_cents: null, payments_cents: null, balance_due_cents: null },
    }), snap);
    const s = fired(r, 'R4', 'subtotal');
    expect(s).toHaveLength(1);
    expect(s[0].amount_cents).toBe(500);
    expect(s[0].counts_toward_headline).toBe(false);
    expect(r.headline.amount_cents).toBe(0);
  });

  it('includes charge reversals (credits) but not adjustments or payments in the total-charges check', () => {
    const r = analyze(bill([
      line({ id: 'L1', amount_cents: 1000 }), line({ id: 'L2', amount_cents: 1000 }),
      line({ id: 'L3', kind: 'credit', quantity: '-1', unit_price_cents: 1000, amount_cents: -1000 }),
      line({ id: 'L4', kind: 'adjustment', quantity: null, unit_price_cents: null, amount_cents: -500 }),
    ], { totals: { total_charges_cents: 1000, adjustments_cents: -500, payments_cents: 0, balance_due_cents: 500 } }), snap);
    expect(fired(r, 'R4')).toHaveLength(0);
  });

  it('does not check a subtotal on an incomplete statement', () => {
    const r = analyze(bill([line({ id: 'L1', amount_cents: 1000 })], {
      completeness: 'partial', totals: { total_charges_cents: 9999, adjustments_cents: null, payments_cents: null, balance_due_cents: null },
    }), snap);
    expect(fired(r, 'R4', 'subtotal')).toHaveLength(0);
    expect(unchecked(r, 'R4').some((u) => u.variant === 'subtotal' && u.reason === 'statement_incomplete')).toBe(true);
  });
  it('reports an incomplete statement ahead of missing totals (first page of a longer statement)', () => {
    const r = analyze(bill([line({ id: 'L1', amount_cents: 1000 })], {
      completeness: 'partial', totals: { total_charges_cents: null, adjustments_cents: null, payments_cents: null, balance_due_cents: null },
    }), snap);
    expect(unchecked(r, 'R4').filter((u) => u.variant === 'subtotal').map((u) => u.reason)).toEqual(['statement_incomplete']);
  });

  it('removes a line error from the headline when the printed total already uses the corrected amount', () => {
    // L1 printed 240.66 but 2 × 102.33 = 204.66; the total 214.66 = 204.66 + 10.00 → the error did not reach the total.
    const r = analyze(bill([
      line({ id: 'L1', quantity: '2', unit_price_cents: 10233, amount_cents: 24066 }),
      line({ id: 'L2', amount_cents: 1000 }),
    ], { totals: { total_charges_cents: 21466, adjustments_cents: null, payments_cents: null, balance_due_cents: null } }), snap);
    const f = fired(r, 'R4', 'line')[0];
    expect(f.counts_toward_headline).toBe(false);
    expect(f.notes.map((n) => n.key)).toContain('r4.note.total_uses_corrected');
    expect(r.headline.amount_cents).toBe(0);
    expect(fired(r, 'R4', 'subtotal')).toHaveLength(1);
  });

  it('checks balance = charges + adjustments + payments only when every component is printed', () => {
    const lines = [line({ id: 'L1', amount_cents: 10000 })];
    const good = analyze(bill(lines, { totals: { total_charges_cents: 10000, adjustments_cents: -2000, payments_cents: -1000, balance_due_cents: 7000 } }), snap);
    expect(fired(good, 'R4', 'balance')).toHaveLength(0);
    const bad = analyze(bill(lines, { totals: { total_charges_cents: 10000, adjustments_cents: -2000, payments_cents: -1000, balance_due_cents: 7500 } }), snap);
    expect(fired(bad, 'R4', 'balance')[0].amount_cents).toBe(500);
    expect(fired(bad, 'R4', 'balance')[0].counts_toward_headline).toBe(false);
    const unknown = analyze(bill(lines, { totals: { total_charges_cents: 10000, adjustments_cents: null, payments_cents: null, balance_due_cents: 7500 } }), snap);
    expect(fired(unknown, 'R4', 'balance')).toHaveLength(0);
    expect(unchecked(unknown, 'R4').some((u) => u.variant === 'balance' && u.reason === 'totals_missing')).toBe(true);
  });
});

describe('R1 possible duplicate', () => {
  const dup = { code: 'J1885', description: 'KETOROLAC 15 MG INJ', quantity: '1', unit_price_cents: 10000, amount_cents: 10000, unit: '15 MG' };
  it('asks to verify identical lines when modifiers are visible, with no dollar recovery', () => {
    const r = analyze(bill([line({ id: 'L1', ...dup }), line({ id: 'L2', ...dup })]), snap);
    const f = fired(r, 'R1');
    expect(f).toHaveLength(1);
    expect(f[0].line_ids).toEqual(['L1', 'L2']);
    expect(f[0].amount_cents).toBeNull();
    expect(f[0].counts_toward_headline).toBe(false);
  });
  it('abstains when the document shows no modifier column', () => {
    const r = analyze(bill([line({ id: 'L1', ...dup, modifiers_visible: false }), line({ id: 'L2', ...dup, modifiers_visible: false })]), snap);
    expect(fired(r, 'R1')).toHaveLength(0);
    expect(unchecked(r, 'R1')[0].reason).toBe('modifiers_not_shown');
  });
  it('does not fire for bilateral modifiers or distinct encounters', () => {
    const bil = analyze(bill([line({ id: 'L1', ...dup, modifiers: ['LT'] }), line({ id: 'L2', ...dup, modifiers: ['RT'] })]), snap);
    expect(fired(bil, 'R1')).toHaveLength(0);
    const enc = analyze(bill([line({ id: 'L1', ...dup, encounter: 'A' }), line({ id: 'L2', ...dup, encounter: 'B' })]), snap);
    expect(fired(enc, 'R1')).toHaveLength(0);
  });
  it('does not ask about a charge posted twice when a matching reversal credit cancels one of them', () => {
    const r = analyze(bill([
      line({ id: 'L1', ...dup }), line({ id: 'L2', ...dup }),
      line({ id: 'L3', ...dup, kind: 'credit', quantity: '-1', unit_price_cents: 10000, amount_cents: -10000 }),
    ]), snap);
    expect(fired(r, 'R1')).toHaveLength(0);
  });
  it('does not treat a charge and its reversal as duplicates', () => {
    const r = analyze(bill([line({ id: 'L1', ...dup }), line({ id: 'L2', ...dup, kind: 'credit', unit_price_cents: -10000, amount_cents: -10000 })]), snap);
    expect(fired(r, 'R1')).toHaveLength(0);
  });
});

describe('R5 hospital published gross charge', () => {
  it('compares a unit price with the single matching published gross charge in the same unit', () => {
    const r = analyze(bill([line({ id: 'L1', code: 'J1885', unit: '15 MG', quantity: '2', unit_price_cents: 12000, amount_cents: 24000 })]), snap);
    const f = fired(r, 'R5')[0];
    expect(f.classification).toBe('price_benchmark');
    expect(f.amount_cents).toBe(4000);
    expect(f.counts_toward_headline).toBe(false);
    expect(f.receipt.reference?.locator).toContain('101');
    expect(f.receipt.reference?.synthetic).toBe(true);
  });
  it('passes at or below 101% of the published charge', () => {
    const r = analyze(bill([line({ id: 'L1', code: 'J1885', unit: '15 MG', unit_price_cents: 10100, amount_cents: 10100 })]), snap);
    expect(fired(r, 'R5')).toHaveLength(0);
    expect(check(r, 'R5').passed).toBe(1);
  });
  it('abstains when the code matches several items with different prices', () => {
    const r = analyze(bill([line({ id: 'L1', code: 'J2405', unit: '4 MG', unit_price_cents: 9000, amount_cents: 9000 })]), snap);
    expect(fired(r, 'R5')).toHaveLength(0);
    expect(unchecked(r, 'R5')[0].reason).toBe('ambiguous_reference');
  });
  it('uses the printed chargemaster number to resolve an ambiguous code', () => {
    const r = analyze(bill([line({ id: 'L1', code: 'J2405', charge_code: 'C-200', unit: '4 MG', unit_price_cents: 9000, amount_cents: 9000 })]), snap);
    expect(fired(r, 'R5')).toHaveLength(1);
  });
  it('abstains on unknown or mismatched drug units', () => {
    const unknown = analyze(bill([line({ id: 'L1', code: 'J1885', unit: null, unit_price_cents: 90000, amount_cents: 90000 })]), snap);
    expect(unchecked(unknown, 'R5')[0].reason).toBe('unit_unknown');
    const mism = analyze(bill([line({ id: 'L1', code: 'J1885', unit: '30 MG', unit_price_cents: 90000, amount_cents: 90000 })]), snap);
    expect(unchecked(mism, 'R5')[0].reason).toBe('unit_mismatch');
  });
  it('abstains when the bill is not matched to the reference facility', () => {
    const r = analyze(bill([line({ id: 'L1', code: 'J1885', unit: '15 MG', unit_price_cents: 90000, amount_cents: 90000 })], { reference_facility_id: null }), snap);
    expect(fired(r, 'R5')).toHaveLength(0);
    expect(check(r, 'R5').applicable).toBe(false);
    expect(check(r, 'R5').not_applicable_reason).toBe('facility_not_matched');
  });
  it('reports CPT codes as outside the public build rather than "no match"', () => {
    const r = analyze(bill([line({ id: 'L1', code: '99283', unit_price_cents: 90000, amount_cents: 90000 })]), { ...snap, scope: 'public' });
    expect(unchecked(r, 'R5')[0].reason).toBe('reference_not_in_public_build');
  });
  it('abstains when the service date is far older than the dated hospital file', () => {
    const r = analyze(bill([line({ id: 'L1', code: 'J1885', unit: '15 MG', service_date: '2024-06-01', unit_price_cents: 90000, amount_cents: 90000 })], { service_from: '2024-06-01', service_to: '2024-06-01' }), snap);
    expect(unchecked(r, 'R5')[0].reason).toBe('reference_date_distant');
  });
  it('abstains for inpatient or professional statements', () => {
    const ip = analyze(bill([line({ id: 'L1', code: 'J1885', unit: '15 MG', unit_price_cents: 90000, amount_cents: 90000 })], { setting: 'inpatient' }), snap);
    expect(check(ip, 'R5').not_applicable_reason).toBe('setting_not_outpatient');
    const pro = analyze(bill([line({ id: 'L1', code: 'J1885', unit: '15 MG', unit_price_cents: 90000, amount_cents: 90000 })], { component: 'professional' }), snap);
    expect(check(pro, 'R5').not_applicable_reason).toBe('component_not_facility');
  });
});

describe('R6 self-pay cash price', () => {
  const l = () => line({ id: 'L1', code: 'J1885', unit: '15 MG', quantity: '2', unit_price_cents: 10000, amount_cents: 20000 });
  it('asks about the published discounted cash price for a confirmed self-pay bill', () => {
    const f = fired(analyze(bill([l()]), snap), 'R6')[0];
    expect(f.classification).toBe('cash_price_question');
    expect(f.amount_cents).toBe(7000);
    expect(f.counts_toward_headline).toBe(false);
  });
  it('does not apply unless self-pay is explicitly confirmed', () => {
    expect(check(analyze(bill([l()], { payer: 'insured', self_pay_confirmed: false }), snap), 'R6').applicable).toBe(false);
    expect(check(analyze(bill([l()], { payer: 'self_pay', self_pay_confirmed: false }), snap), 'R6').not_applicable_reason).toBe('not_self_pay');
  });
  it('abstains when the bill already shows discounts that cannot be allocated to lines', () => {
    const r = analyze(bill([l(), line({ id: 'L2', kind: 'adjustment', description: 'SELF-PAY DISCOUNT', quantity: null, unit_price_cents: null, amount_cents: -7000 })]), snap);
    expect(fired(r, 'R6')).toHaveLength(0);
    expect(unchecked(r, 'R6')[0].reason).toBe('discounts_not_allocable');
  });
});

describe('R7 published negotiated maximum', () => {
  it('shows informational context for an insured bill above a consistent published maximum', () => {
    const r = analyze(bill([line({ id: 'L1', code: 'A4216', quantity: '1', unit_price_cents: 2000, amount_cents: 2000 })], { payer: 'insured', self_pay_confirmed: false }), snap);
    const f = fired(r, 'R7')[0];
    expect(f.classification).toBe('negotiated_context');
    expect(f.evidence).toBe('weak');
    expect(f.counts_toward_headline).toBe(false);
  });
  it('abstains when the published maximum differs across payer rows', () => {
    const r = analyze(bill([line({ id: 'L1', code: 'G0378', quantity: '1', unit_price_cents: 30000, amount_cents: 30000 })], { payer: 'insured', self_pay_confirmed: false }), snap);
    expect(unchecked(r, 'R7')[0].reason).toBe('ambiguous_reference');
  });
  it('does not apply to self-pay bills', () => {
    expect(check(analyze(bill([line({ id: 'L1', code: 'A4216' })]), snap), 'R7').applicable).toBe(false);
  });
});

describe('R8 service date outside the visit', () => {
  it('asks about a line dated outside the confirmed service period', () => {
    const r = analyze(bill([line({ id: 'L1' }), line({ id: 'L2', service_date: '2026-11-09' })]), snap);
    expect(fired(r, 'R8').map((f) => f.line_ids)).toEqual([['L2']]);
    expect(fired(r, 'R8')[0].amount_cents).toBeNull();
  });
  it('abstains when the visit interval or line date is unknown', () => {
    const r = analyze(bill([line({ id: 'L1', service_date: '2026-11-09' })], { service_from: null, service_to: null }), snap);
    expect(check(r, 'R8').not_applicable_reason).toBe('interval_unknown');
    const d = analyze(bill([line({ id: 'L1', service_date: null })]), snap);
    expect(unchecked(d, 'R8')[0].reason).toBe('date_unknown');
  });
});

describe('R2 Medicare outpatient MUE', () => {
  it('MAI 3 aggregates units for the same code and date, with a clinical-exception note', () => {
    const r = analyze(bill([
      line({ id: 'L1', code: 'J1885', unit: '15 MG', quantity: '5', unit_price_cents: 100, amount_cents: 500 }),
      line({ id: 'L2', code: 'J1885', unit: '15 MG', quantity: '4', unit_price_cents: 100, amount_cents: 400 }),
    ]), snap);
    const f = fired(r, 'R2')[0];
    expect(f.line_ids).toEqual(['L1', 'L2']);
    expect(f.classification).toBe('unit_limit_question');
    expect(f.notes.map((n) => n.key)).toEqual(expect.arrayContaining(['r2.note.not_binding', 'r2.note.mai3_clinical']));
    expect(f.amount_cents).toBeNull();
  });
  it('MAI 1 tests each line separately', () => {
    const per = analyze(bill([line({ id: 'L1', code: 'J7120', unit: '1000 ML', quantity: '3', unit_price_cents: 100, amount_cents: 300 })]), snap);
    expect(fired(per, 'R2')).toHaveLength(1);
    const split = analyze(bill([
      line({ id: 'L1', code: 'J7120', unit: '1000 ML', quantity: '2', unit_price_cents: 100, amount_cents: 200 }),
      line({ id: 'L2', code: 'J7120', unit: '1000 ML', quantity: '2', unit_price_cents: 100, amount_cents: 200 }),
    ]), snap);
    expect(fired(split, 'R2')).toHaveLength(0);
  });
  it('MAI 2 aggregates by date of service', () => {
    const r = analyze(bill([line({ id: 'L1', code: 'G0480' }), line({ id: 'L2', code: 'G0480', service_date: '2026-11-02' })], { }), snap);
    expect(fired(r, 'R2')).toHaveLength(1);
  });
  it('abstains on unknown units, drug lines without a matching billing unit, or dates outside the edit quarter', () => {
    const q = analyze(bill([line({ id: 'L1', code: 'J1885', unit: '15 MG', quantity: null })]), snap);
    expect(unchecked(q, 'R2')[0].reason).toBe('units_unknown');
    const u = analyze(bill([line({ id: 'L1', code: 'J1885', unit: 'EA', quantity: '20' })]), snap);
    expect(unchecked(u, 'R2')[0].reason).toBe('unit_mismatch');
    const d = analyze(bill([line({ id: 'L1', code: 'G0378', service_date: '2026-09-15', quantity: '100' })], { service_from: '2026-09-15', service_to: '2026-09-15' }), snap);
    expect(unchecked(d, 'R2')[0].reason).toBe('reference_not_effective');
  });
  it('does not apply to professional statements', () => {
    expect(check(analyze(bill([line({ code: 'G0378' })], { component: 'professional' }), snap), 'R2').applicable).toBe(false);
  });
});

describe('R3 Medicare hospital outpatient PTP', () => {
  it('flags an active indicator-0 pair billed on the same date', () => {
    const r = analyze(bill([line({ id: 'L1', code: 'J7120' }), line({ id: 'L2', code: 'J7050' })]), snap);
    expect(fired(r, 'R3')[0].line_ids).toEqual(['L1', 'L2']);
  });
  it('respects documented modifiers for indicator 1 and abstains when modifiers are not shown', () => {
    const doc = analyze(bill([line({ id: 'L1', code: 'G0480' }), line({ id: 'L2', code: 'G0479', modifiers: ['59'] })]), snap);
    expect(fired(doc, 'R3')).toHaveLength(0);
    const hidden = analyze(bill([line({ id: 'L1', code: 'G0480', modifiers_visible: false }), line({ id: 'L2', code: 'G0479', modifiers_visible: false })]), snap);
    expect(fired(hidden, 'R3')).toHaveLength(0);
    expect(unchecked(hidden, 'R3')[0].reason).toBe('modifier_context_unknown');
  });
  it('ignores deleted edits, indicator 9 and different dates', () => {
    expect(fired(analyze(bill([line({ code: 'J1885' }), line({ code: 'J2405' })]), snap), 'R3')).toHaveLength(0);
    expect(fired(analyze(bill([line({ code: 'G0378' }), line({ code: 'J1885' })]), snap), 'R3')).toHaveLength(0);
    expect(fired(analyze(bill([line({ code: 'J7120' }), line({ code: 'J7050', service_date: '2026-11-03' })], { service_to: '2026-11-03' }), snap), 'R3')).toHaveLength(0);
  });
  it('reports the rule as not run when no PTP edits are loaded', () => {
    const r = analyze(bill([line({ code: 'J7120' }), line({ code: 'J7050' })]), { ...snap, ptp: [] });
    expect(check(r, 'R3').applicable).toBe(false);
    expect(check(r, 'R3').not_applicable_reason).toBe('reference_not_loaded');
  });
});

describe('R9 Medicare separately-paid benchmark', () => {
  it('shows a ratio above the configurable threshold for a separately payable code', () => {
    const r = analyze(bill([line({ id: 'L1', code: 'G0378', quantity: '4', unit_price_cents: 30000, amount_cents: 120000 })]), snap);
    const f = fired(r, 'R9')[0];
    expect(f.classification).toBe('medicare_benchmark');
    expect(f.counts_toward_headline).toBe(false);
    expect(f.amount_cents).toBeNull();
    expect(f.receipt.equation.params.ratio).toBe(6);
    const hi = analyze(bill([line({ id: 'L1', code: 'G0378', quantity: '4', unit_price_cents: 30000, amount_cents: 120000 })]), snap, { ...DEFAULT_CONFIG, r9_ratio_threshold: 10 });
    expect(fired(hi, 'R9')).toHaveLength(0);
  });
  it('abstains with context when packaging status is unknown, and for packaged codes', () => {
    const r = analyze(bill([line({ id: 'L1', code: 'J1885', unit: '15 MG', unit_price_cents: 10000, amount_cents: 10000 })]), snap);
    const u = unchecked(r, 'R9')[0];
    expect(u.reason).toBe('packaging_unknown');
    expect(u.context.find((c) => c.kind === 'mills')?.value).toBe(569);
    const p = analyze(bill([line({ id: 'L1', code: 'J2405', charge_code: 'C-200', unit: '4 MG', unit_price_cents: 2500, amount_cents: 2500 })]), snap);
    expect(unchecked(p, 'R9')[0].reason).toBe('packaged');
  });
});

describe('R10 routine supplies', () => {
  it('asks an informational question for a listed phrase and cites the phrase', () => {
    const r = analyze(bill([line({ id: 'L1', description: 'EXAM GLOVES STERILE' })]), snap, { ...DEFAULT_CONFIG, supply_phrases: ['GLOVES'] });
    const f = fired(r, 'R10')[0];
    expect(f.classification).toBe('supply_question');
    expect(f.explanation.params.phrase).toBe('GLOVES');
    expect(f.amount_cents).toBeNull();
  });
  it('matches whole words only', () => {
    const r = analyze(bill([line({ id: 'L1', description: 'FOXGLOVESTRIKE' })]), snap, { ...DEFAULT_CONFIG, supply_phrases: ['GLOVES'] });
    expect(fired(r, 'R10')).toHaveLength(0);
  });
});

describe('headline and overlap', () => {
  it('worksheet: one line with an R4 error that is also above gross and cash price counts only the R4 amount', () => {
    // 2 × $120.00 = $240.00 but printed $276.00 (R4 +$36.00). Unit $120.00 vs gross $100.00 (R5) and cash $65.00 (R6).
    const r = analyze(bill([line({ id: 'L1', code: 'J1885', unit: '15 MG', quantity: '2', unit_price_cents: 12000, amount_cents: 27600 })]), snap);
    expect(fired(r, 'R4', 'line')[0].amount_cents).toBe(3600);
    expect(fired(r, 'R5')[0].amount_cents).toBe(4000);
    expect(fired(r, 'R6')[0].amount_cents).toBe(11000);
    expect(r.headline.amount_cents).toBe(3600);
    expect(r.findings.filter((f) => f.counts_toward_headline).map((f) => f.rule)).toEqual(['R4']);
  });

  it('a clean bill reports which checks ran and how many lines could not be checked', () => {
    const r = analyze(bill([
      line({ id: 'L1', code: 'J1885', unit: '15 MG', quantity: '1', unit_price_cents: 6500, amount_cents: 6500 }),
      line({ id: 'L2', code: '99283', quantity: '1', unit_price_cents: 50000, amount_cents: 50000 }),
    ], { totals: { total_charges_cents: 56500, adjustments_cents: null, payments_cents: null, balance_due_cents: null } }), { ...snap, scope: 'public' });
    expect(r.findings).toHaveLength(0);
    expect(r.headline.amount_cents).toBe(0);
    expect(check(r, 'R4').passed).toBeGreaterThanOrEqual(2);
    expect(r.counts.unchecked_lines).toBeGreaterThan(0);
    expect(r.checks).toHaveLength(10);
  });

  it('is deterministic, JSON-safe and does not mutate its input', () => {
    const b = bill([line({ id: 'L1', quantity: '2', unit_price_cents: 10233, amount_cents: 24066 })]);
    const before = JSON.stringify(b);
    const a1 = analyze(b, snap);
    const a2 = analyze(JSON.parse(before), snap);
    expect(JSON.stringify(b)).toBe(before);
    expect(JSON.stringify(a1)).toBe(JSON.stringify(a2));
    expect(JSON.parse(JSON.stringify(a1))).toEqual(a1);
    expect(a1.bill_digest).toMatch(/^[0-9a-f]{8}$/);
  });
});

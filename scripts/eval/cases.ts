/**
 * Evaluation cases — SYNTHETIC bills with truth labels declared BY HAND from each scenario's construction,
 * written before the engine was run on them. Never derive expectations from engine output.
 *
 * Truth key = (rule, variant for R4, sorted stable line ids). Expected abstentions are scored separately.
 * Reference values come from the committed public snapshot (real, dated) or from the synthetic fixture
 * snapshot (tests/engine/fixtures.ts) for rules whose real reference is not loaded (R3 PTP, MAI 1, R9 OPPS).
 */
import type { Bill, BillLine } from '../../lib/schema/bill';
import type { HospitalItem, ReferenceSnapshot } from '../../lib/schema/reference';

export type Truth = { rule: string; variant?: string; lines: string[] };
export type Abstain = { rule: string; lines: string[]; reason: string };
export type EvalCase = {
  id: string; title: string; snapshot: 'public' | 'fixture'; holdout: boolean; clean: boolean;
  tags: string[]; bill: Bill; expected: Truth[]; abstain: Abstain[]; headline_cents: number;
};

// ---------- deterministic PRNG (mulberry32) for filler choice
export const GENERATOR_SEED = 20261210;
function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const DOSE: Record<string, string> = { ME: 'MG', ML: 'ML', UN: 'UNITS', GM: 'G', GR: 'G', F2: 'IU', EA: 'EA' };
export const unitOf = (i: HospitalItem) => (i.drug_unit && i.drug_unit_type ? `${Number(i.drug_unit)} ${DOSE[i.drug_unit_type] ?? i.drug_unit_type}` : null);

export function buildCases(pub: ReferenceSnapshot, fix: ReferenceSnapshot): EvalCase[] {
  const rand = rng(GENERATOR_SEED);
  const byCode = new Map<string, HospitalItem[]>();
  for (const i of pub.hospital_items) byCode.set(i.hcpcs, [...(byCode.get(i.hcpcs) ?? []), i]);
  const single = (code: string) => { const it = byCode.get(code); if (!it || it.length !== 1) throw new Error(`eval needs a single public item for ${code}`); return it[0]; };
  // Neutral filler pool: single unambiguous items, both prices present, no supply words, MUE ≥ 1.
  const mueCodes = new Set(pub.mue.filter((m) => m.mue_value >= 1).map((m) => m.hcpcs));
  const pool = [...byCode.entries()].filter(([c, it]) => it.length === 1 && it[0].gross_cents && it[0].cash_cents && mueCodes.has(c) && /^J/.test(c) && it[0].inconsistent_fields.includes('max'))
    .map(([, it]) => it[0]).sort((a, b) => a.hcpcs.localeCompare(b.hcpcs));
  const pick = (exclude: string[]) => { for (;;) { const i = pool[Math.floor(rand() * pool.length)]; if (!exclude.includes(i.hcpcs)) return i; } };

  let date = '2026-11-14';
  const L = (id: number, p: Partial<BillLine>): BillLine => ({
    id: `L${id}`, kind: 'charge', service_date: date, revenue_code: '0636', code: null, charge_code: null, modifiers: [], modifiers_visible: false,
    description: 'SYNTHETIC LINE', quantity: '1', unit: null, unit_price_cents: 0, amount_cents: 0, provider_scope: null, encounter: null,
    provenance: { page: 1, row: id, original: {}, source: 'manual', edited: [] }, ...p,
  });
  const item = (id: number, i: HospitalItem, price: 'gross' | 'cash', qty = '1', extra: Partial<BillLine> = {}): BillLine => {
    const unit = price === 'gross' ? i.gross_cents! : i.cash_cents!;
    const q = Number(qty);
    return L(id, { code: i.hcpcs, description: i.description.slice(0, 40), unit: unitOf(i), quantity: qty, unit_price_cents: unit, amount_cents: Math.round(unit * q), ...extra });
  };
  const cpt = (id: number, code: string, cents: number, extra: Partial<BillLine> = {}) => L(id, { code, revenue_code: '0450', description: `SERVICE ${code}`, unit_price_cents: cents, amount_cents: cents, ...extra });
  const B = (lines: BillLine[], p: Partial<Bill> = {}): Bill => {
    const chargeSum = lines.filter((l) => l.kind === 'charge' || l.kind === 'credit').reduce((s, l) => s + (l.amount_cents ?? 0), 0);
    return {
      schema_version: 1, hospital_name: 'Washington Hospital, Fremont CA', reference_facility_id: 'wthd-fremont', setting: 'outpatient', component: 'facility',
      payer: 'self_pay', self_pay_confirmed: true, service_from: date, service_to: date, admit_date: null, discharge_date: null, statement_type: 'itemized', completeness: 'complete',
      totals: { total_charges_cents: chargeSum, adjustments_cents: null, payments_cents: null, balance_due_cents: null }, lines, ...p,
    };
  };
  const insured = { payer: 'insured' as const, self_pay_confirmed: false };
  const fx = (code: string) => fix.hospital_items.find((i) => i.hcpcs === code)!;
  const cases: EvalCase[] = [];
  const add = (c: Omit<EvalCase, 'clean'> & { clean?: boolean }) => cases.push({ clean: false, ...c });

  const J1200 = single('J1200'), J0780 = single('J0780'), J2060 = single('J2060'), G0008 = single('G0008');

  // ---------------- clean controls
  { const f = [pick([]), pick([])]; add({ id: 'C01', title: 'Self-pay, lines at published cash price, totals consistent', snapshot: 'public', holdout: false, clean: true, tags: ['clean', 'self_pay'],
    bill: B([item(1, f[0], 'cash'), item(2, f[1], 'cash'), cpt(3, '99283', 95000)], { totals: { total_charges_cents: f[0].cash_cents! + f[1].cash_cents! + 95000, adjustments_cents: 0, payments_cents: 0, balance_due_cents: f[0].cash_cents! + f[1].cash_cents! + 95000 } }),
    expected: [], abstain: [{ rule: 'R5', lines: ['L3'], reason: 'reference_not_in_public_build' }], headline_cents: 0 }); }
  { const f = pick([]); const total = f.gross_cents! + J2060.gross_cents! + 142500; add({ id: 'C02', title: 'Insured, contractual adjustment and payment, balance consistent', snapshot: 'public', holdout: false, clean: true, tags: ['clean', 'insured', 'credits'],
    bill: B([item(1, f, 'gross'), item(2, J2060, 'gross'), cpt(3, '99283', 142500), L(4, { kind: 'adjustment', description: 'CONTRACTUAL ADJUSTMENT', quantity: null, unit_price_cents: null, amount_cents: -98000 }), L(5, { kind: 'payment', description: 'INSURANCE PAYMENT', quantity: null, unit_price_cents: null, amount_cents: -52000 })],
      { ...insured, totals: { total_charges_cents: total, adjustments_cents: -98000, payments_cents: -52000, balance_due_cents: total - 150000 } }),
    expected: [], abstain: [{ rule: 'R7', lines: ['L2'], reason: 'ambiguous_reference' }], headline_cents: 0 }); }
  add({ id: 'C03', title: 'Duplicate-looking lines in two distinct encounters', snapshot: 'public', holdout: false, clean: true, tags: ['clean', 'duplicate_lookalike'],
    bill: B([item(1, J1200, 'cash', '1', { encounter: 'ENC-A', modifiers_visible: true }), item(2, J1200, 'cash', '1', { encounter: 'ENC-B', modifiers_visible: true })]), expected: [], abstain: [], headline_cents: 0 });
  add({ id: 'C04', title: 'Charge posted twice and reversed once', snapshot: 'public', holdout: false, clean: true, tags: ['clean', 'credits', 'duplicate_lookalike'],
    bill: B([item(1, J0780, 'cash', '1', { modifiers_visible: true }), item(2, J0780, 'cash', '1', { modifiers_visible: true }), item(3, J0780, 'cash', '-1', { kind: 'credit', modifiers_visible: true, description: 'REVERSAL ' + J0780.description.slice(0, 30), unit_price_cents: J0780.cash_cents!, amount_cents: -J0780.cash_cents! })]),
    expected: [], abstain: [], headline_cents: 0 });
  add({ id: 'C05', title: 'Unknown payer, page 1 of 2 (partial)', snapshot: 'public', holdout: false, clean: true, tags: ['clean', 'partial', 'unknown_coverage'],
    bill: B([item(1, J1200, 'gross'), cpt(2, '85025', 14800)], { payer: 'unknown', self_pay_confirmed: false, completeness: 'partial' }), expected: [], abstain: [], headline_cents: 0 });
  add({ id: 'C06', title: 'Bilateral imaging lines LT/RT (modifiers visible)', snapshot: 'public', holdout: true, clean: true, tags: ['clean', 'modifiers', 'duplicate_lookalike'],
    bill: B([cpt(1, '73030', 31000, { modifiers: ['LT'], modifiers_visible: true }), cpt(2, '73030', 31000, { modifiers: ['RT'], modifiers_visible: true })]), expected: [], abstain: [], headline_cents: 0 });

  // ---------------- R4 arithmetic
  { const f = pick([]); add({ id: 'A01', title: 'Quantity × price below printed amount', snapshot: 'public', holdout: false, tags: ['arithmetic'],
    bill: B([item(1, f, 'cash'), item(2, J0780, 'cash', '2', { amount_cents: J0780.cash_cents! * 3 })]), expected: [{ rule: 'R4', variant: 'line', lines: ['L2'] }], abstain: [], headline_cents: J0780.cash_cents! }); }
  add({ id: 'A02', title: 'Understatement is reported, not added', snapshot: 'public', holdout: false, tags: ['arithmetic'],
    bill: B([item(1, J1200, 'cash', '3', { amount_cents: J1200.cash_cents! * 2 })]), expected: [{ rule: 'R4', variant: 'line', lines: ['L1'] }], abstain: [], headline_cents: 0 });
  add({ id: 'A03', title: 'Two independent line errors', snapshot: 'public', holdout: false, tags: ['arithmetic'],
    bill: B([item(1, J1200, 'cash', '1', { amount_cents: J1200.cash_cents! + 1000 }), item(2, J2060, 'cash'), item(3, J0780, 'cash', '2', { amount_cents: J0780.cash_cents! * 2 + 2500 })]),
    expected: [{ rule: 'R4', variant: 'line', lines: ['L1'] }, { rule: 'R4', variant: 'line', lines: ['L3'] }], abstain: [], headline_cents: 3500 });
  { const lines = [item(1, J0780, 'cash', '2', { amount_cents: J0780.cash_cents! * 2 + 3600 }), item(2, J1200, 'cash')];
    add({ id: 'A04', title: 'Line error not carried into printed total (total uses corrected amount)', snapshot: 'public', holdout: true, tags: ['arithmetic', 'overlap'],
      bill: B(lines, { totals: { total_charges_cents: J0780.cash_cents! * 2 + J1200.cash_cents!, adjustments_cents: null, payments_cents: null, balance_due_cents: null } }),
      expected: [{ rule: 'R4', variant: 'line', lines: ['L1'] }, { rule: 'R4', variant: 'subtotal', lines: [] }], abstain: [], headline_cents: 0 }); }
  add({ id: 'A05', title: 'Total charges differ from line sum', snapshot: 'public', holdout: false, tags: ['arithmetic', 'subtotal'],
    bill: B([item(1, J1200, 'cash'), item(2, J2060, 'cash')], { totals: { total_charges_cents: J1200.cash_cents! + J2060.cash_cents! + 5000, adjustments_cents: null, payments_cents: null, balance_due_cents: null } }),
    expected: [{ rule: 'R4', variant: 'subtotal', lines: [] }], abstain: [], headline_cents: 0 });
  { const tot = J1200.gross_cents! + J2060.gross_cents!; add({ id: 'A06', title: 'Balance does not equal charges + adjustments + payments', snapshot: 'public', holdout: false, tags: ['arithmetic', 'balance', 'insured'],
    bill: B([item(1, J1200, 'gross'), item(2, J2060, 'gross')], { ...insured, totals: { total_charges_cents: tot, adjustments_cents: -5000, payments_cents: -2000, balance_due_cents: tot - 5000 } }),
    expected: [{ rule: 'R4', variant: 'balance', lines: [] }], abstain: [{ rule: 'R7', lines: ['L1'], reason: 'ambiguous_reference' }], headline_cents: 0 }); }
  add({ id: 'A07', title: 'Unit price missing: arithmetic abstains', snapshot: 'public', holdout: false, tags: ['arithmetic', 'missing'],
    bill: B([item(1, J1200, 'cash', '2', { unit_price_cents: null, amount_cents: 99999 })], { totals: { total_charges_cents: 99999, adjustments_cents: null, payments_cents: null, balance_due_cents: null } }),
    expected: [], abstain: [{ rule: 'R4', lines: ['L1'], reason: 'fields_missing' }], headline_cents: 0 });
  add({ id: 'A08', title: 'Overlap: arithmetic error on a self-pay line also above gross and cash', snapshot: 'public', holdout: true, tags: ['arithmetic', 'overlap', 'self_pay'],
    bill: B([item(1, J1200, 'gross', '2', { unit_price_cents: J1200.gross_cents! + 2000, amount_cents: (J1200.gross_cents! + 2000) * 2 + 1500 })]),
    expected: [{ rule: 'R4', variant: 'line', lines: ['L1'] }, { rule: 'R5', lines: ['L1'] }, { rule: 'R6', lines: ['L1'] }], abstain: [], headline_cents: 1500 });

  // ---------------- R1
  add({ id: 'D01', title: 'Identical lines, modifiers column visible', snapshot: 'public', holdout: false, tags: ['duplicate'],
    bill: B([item(1, J2060, 'cash', '1', { modifiers_visible: true }), item(2, J1200, 'cash', '1', { modifiers_visible: true }), item(3, J1200, 'cash', '1', { modifiers_visible: true })]),
    expected: [{ rule: 'R1', lines: ['L2', 'L3'] }], abstain: [], headline_cents: 0 });
  add({ id: 'D02', title: 'Identical lines, no modifier column', snapshot: 'public', holdout: false, tags: ['duplicate', 'unknown_modifiers'],
    bill: B([item(1, J1200, 'cash'), item(2, J1200, 'cash')]), expected: [], abstain: [{ rule: 'R1', lines: ['L1', 'L2'], reason: 'modifiers_not_shown' }], headline_cents: 0 });

  // ---------------- R2 MUE
  add({ id: 'M01', title: 'MAI 3: units summed across two lines exceed MUE', snapshot: 'public', holdout: false, tags: ['mue', 'mai3'],
    bill: B([item(1, J1200, 'cash', '5'), item(2, J1200, 'cash', '5', { revenue_code: '0250' })]), expected: [{ rule: 'R2', lines: ['L1', 'L2'] }], abstain: [], headline_cents: 0 });
  add({ id: 'M02', title: 'MAI 2: two administrations on the same date', snapshot: 'public', holdout: false, tags: ['mue', 'mai2'],
    bill: B([item(1, G0008, 'cash', '1', { revenue_code: '0771' }), item(2, G0008, 'cash', '1', { revenue_code: '0771', description: 'VACCINE ADMIN (2ND)' })]), expected: [{ rule: 'R2', lines: ['L1', 'L2'] }], abstain: [], headline_cents: 0 });
  add({ id: 'M03', title: 'MAI 1: per-line limit exceeded on one line (fixture)', snapshot: 'fixture', holdout: false, tags: ['mue', 'mai1', 'fixture'],
    bill: { ...B([item(1, fx('J7120'), 'cash', '3', { unit: '1000 ML' })]), reference_facility_id: 'test-facility' }, expected: [{ rule: 'R2', lines: ['L1'] }], abstain: [], headline_cents: 0 });
  add({ id: 'M04', title: 'MAI 1: split across lines within limit (fixture)', snapshot: 'fixture', holdout: true, tags: ['mue', 'mai1', 'fixture'],
    bill: { ...B([item(1, fx('J7120'), 'cash', '2', { unit: '1000 ML' }), item(2, fx('J7120'), 'cash', '2', { unit: '1000 ML', revenue_code: '0258' })]), reference_facility_id: 'test-facility' }, expected: [], abstain: [], headline_cents: 0 });
  add({ id: 'M05', title: 'Units unknown: MUE abstains', snapshot: 'public', holdout: false, tags: ['mue', 'missing'],
    bill: B([item(1, J1200, 'cash', '1', { quantity: null })], { totals: { total_charges_cents: null, adjustments_cents: null, payments_cents: null, balance_due_cents: null } }),
    expected: [], abstain: [{ rule: 'R2', lines: ['L1'], reason: 'units_unknown' }], headline_cents: 0 });
  date = '2026-09-20';
  add({ id: 'M06', title: 'Service date before the MUE quarter', snapshot: 'public', holdout: true, tags: ['mue', 'date', 'inactive'],
    bill: B([item(1, J1200, 'cash', '12')]), expected: [], abstain: [{ rule: 'R2', lines: ['L1'], reason: 'reference_not_effective' }], headline_cents: 0 });
  date = '2026-11-14';

  // ---------------- R3 PTP (fixture only; real file not loaded)
  const fxBill = (lines: BillLine[]) => ({ ...B(lines), reference_facility_id: 'test-facility' });
  add({ id: 'P01', title: 'Active indicator-0 pair same date (fixture)', snapshot: 'fixture', holdout: false, tags: ['ptp', 'fixture'],
    bill: fxBill([item(1, fx('J7120'), 'cash', '1', { unit: '1000 ML' }), L(2, { code: 'J7050', description: 'SALINE 250 ML', unit_price_cents: 500, amount_cents: 500 })]), expected: [{ rule: 'R3', lines: ['L1', 'L2'] }], abstain: [], headline_cents: 0 });
  add({ id: 'P02', title: 'Indicator-1 pair with modifier 59 documented (fixture)', snapshot: 'fixture', holdout: false, tags: ['ptp', 'modifiers', 'fixture'],
    bill: fxBill([L(1, { code: 'G0480', modifiers_visible: true, unit_price_cents: 100, amount_cents: 100 }), L(2, { code: 'G0479', modifiers: ['59'], modifiers_visible: true, unit_price_cents: 100, amount_cents: 100 })]), expected: [], abstain: [], headline_cents: 0 });
  add({ id: 'P03', title: 'Deleted edit does not fire (fixture)', snapshot: 'fixture', holdout: true, tags: ['ptp', 'inactive', 'fixture'],
    bill: fxBill([item(1, fx('J1885'), 'cash', '1', { unit: '15 MG' }), L(2, { code: 'J2405', charge_code: 'C-200', unit: '4 MG', unit_price_cents: 1600, amount_cents: 1600 })]), expected: [], abstain: [], headline_cents: 0 });
  add({ id: 'P04', title: 'Indicator-1 pair, modifiers not shown (fixture)', snapshot: 'fixture', holdout: true, tags: ['ptp', 'unknown_modifiers', 'fixture'],
    bill: fxBill([L(1, { code: 'G0480', unit_price_cents: 100, amount_cents: 100 }), L(2, { code: 'G0479', unit_price_cents: 100, amount_cents: 100 })]), expected: [], abstain: [{ rule: 'R3', lines: ['L1', 'L2'], reason: 'modifier_context_unknown' }], headline_cents: 0 });

  // ---------------- R5 / R6 / R7 / R9 (benchmarks)
  add({ id: 'B01', title: 'Insured line priced 50% above the published gross charge', snapshot: 'public', holdout: false, tags: ['benchmark', 'insured'],
    bill: B([item(1, J1200, 'gross', '1', { unit_price_cents: Math.round(J1200.gross_cents! * 1.5), amount_cents: Math.round(J1200.gross_cents! * 1.5) })], insured),
    expected: [{ rule: 'R5', lines: ['L1'] }], abstain: [{ rule: 'R7', lines: ['L1'], reason: 'ambiguous_reference' }], headline_cents: 0 });
  { const amb = byCode.get('J2405')!; add({ id: 'B02', title: 'Ambiguous code (several items, different prices) abstains', snapshot: 'public', holdout: false, tags: ['benchmark', 'ambiguous_mrf'],
    bill: B([L(1, { code: 'J2405', description: 'ONDANSETRON 4 MG INJ', unit: '4 MG', unit_price_cents: Math.max(...amb.map((i) => i.gross_cents ?? 0)) * 2, amount_cents: Math.max(...amb.map((i) => i.gross_cents ?? 0)) * 2 })]),
    expected: [], abstain: [{ rule: 'R5', lines: ['L1'], reason: 'ambiguous_reference' }, { rule: 'R6', lines: ['L1'], reason: 'ambiguous_reference' }], headline_cents: 0 }); }
  add({ id: 'B03', title: 'Self-pay confirmed, two lines at gross: ask about cash price', snapshot: 'public', holdout: false, tags: ['benchmark', 'self_pay'],
    bill: B([item(1, J1200, 'gross'), item(2, J0780, 'gross')]), expected: [{ rule: 'R6', lines: ['L1'] }, { rule: 'R6', lines: ['L2'] }], abstain: [], headline_cents: 0 });
  add({ id: 'B04', title: 'Self-pay not confirmed: no cash-price question', snapshot: 'public', holdout: false, tags: ['benchmark', 'payer_ambiguous'],
    bill: B([item(1, J1200, 'gross')], { payer: 'self_pay', self_pay_confirmed: false }), expected: [], abstain: [], headline_cents: 0 });
  add({ id: 'B05', title: 'Self-pay with a discount already applied', snapshot: 'public', holdout: true, tags: ['benchmark', 'self_pay', 'credits'],
    bill: B([item(1, J1200, 'gross'), L(2, { kind: 'adjustment', description: 'SELF PAY DISCOUNT 35%', quantity: null, unit_price_cents: null, amount_cents: -Math.round(J1200.gross_cents! * 0.35) })]),
    expected: [], abstain: [{ rule: 'R6', lines: ['L1'], reason: 'discounts_not_allocable' }], headline_cents: 0 });
  add({ id: 'B06', title: 'Different hospital (not matched to reference facility)', snapshot: 'public', holdout: true, tags: ['benchmark', 'facility_mismatch'],
    bill: B([item(1, J1200, 'gross', '1', { unit_price_cents: J1200.gross_cents! * 3, amount_cents: J1200.gross_cents! * 3 })], { hospital_name: 'Another Hospital', reference_facility_id: null }), expected: [], abstain: [], headline_cents: 0 });
  add({ id: 'B07', title: 'Insured: charge above consistent published negotiated maximum (fixture)', snapshot: 'fixture', holdout: false, tags: ['benchmark', 'insured', 'fixture'],
    bill: { ...B([item(1, fx('A4216'), 'gross')], insured), reference_facility_id: 'test-facility' }, expected: [{ rule: 'R7', lines: ['L1'] }], abstain: [], headline_cents: 0 });
  add({ id: 'B08', title: 'Separately paid Medicare amount, ratio above 5× (fixture)', snapshot: 'fixture', holdout: false, tags: ['benchmark', 'medicare', 'fixture'],
    // gross $300.00 vs Medicare $50.00/hour = 6.0× (> 5). Construction fixed 2026-12-10: first draft used cash ($195 = 3.9×), which contradicted the title.
    bill: { ...B([item(1, fx('G0378'), 'gross', '4')]), reference_facility_id: 'test-facility' }, expected: [{ rule: 'R9', lines: ['L1'] }, { rule: 'R6', lines: ['L1'] }], abstain: [], headline_cents: 0 }); // self-pay confirmed + gross > cash ⇒ R6 too
  add({ id: 'B11', title: 'Medicare ratio below threshold (3.9×) stays quiet (fixture)', snapshot: 'fixture', holdout: true, tags: ['benchmark', 'medicare', 'fixture'],
    bill: { ...B([item(1, fx('G0378'), 'cash', '4')]), reference_facility_id: 'test-facility' }, expected: [], abstain: [], headline_cents: 0 });
  add({ id: 'B09', title: 'Drug with ASP limit but unknown packaging: R9 abstains', snapshot: 'public', holdout: false, tags: ['benchmark', 'medicare', 'packaged'],
    bill: B([item(1, J1200, 'cash')]), expected: [], abstain: [{ rule: 'R9', lines: ['L1'], reason: 'packaging_unknown' }], headline_cents: 0 });
  add({ id: 'B10', title: 'Professional statement: facility references do not apply', snapshot: 'public', holdout: true, tags: ['benchmark', 'professional'],
    bill: B([item(1, J1200, 'gross', '1', { unit_price_cents: J1200.gross_cents! * 2, amount_cents: J1200.gross_cents! * 2 })], { component: 'professional' }), expected: [], abstain: [], headline_cents: 0 });

  // ---------------- R8 / R10
  add({ id: 'T01', title: 'Line dated after the visit', snapshot: 'public', holdout: false, tags: ['date'],
    bill: B([item(1, J1200, 'cash'), item(2, J2060, 'cash', '1', { service_date: '2026-11-21' })]), expected: [{ rule: 'R8', lines: ['L2'] }], abstain: [], headline_cents: 0 });
  add({ id: 'T02', title: 'Missing line date', snapshot: 'public', holdout: false, tags: ['date', 'missing'],
    bill: B([item(1, J1200, 'cash', '1', { service_date: null })]), expected: [], abstain: [{ rule: 'R8', lines: ['L1'], reason: 'date_unknown' }], headline_cents: 0 });
  add({ id: 'S01', title: 'Routine supply billed separately', snapshot: 'public', holdout: false, tags: ['supply'],
    bill: B([item(1, J1200, 'cash'), L(2, { revenue_code: '0270', description: 'IV START KIT', unit_price_cents: 3800, amount_cents: 3800 })]), expected: [{ rule: 'R10', lines: ['L2'] }], abstain: [], headline_cents: 0 });

  // ---------------- adversarial regressions from the independent false-positive review (2026-12-10)
  { const c = J0780.cash_cents!; add({ id: 'V01', title: 'Erroneous line reversed and re-billed correctly: nothing reaches the balance', snapshot: 'public', holdout: false, tags: ['review', 'arithmetic', 'credits'],
    bill: B([item(1, J0780, 'cash', '2', { amount_cents: c * 3 }), item(2, J0780, 'cash', '-2', { kind: 'credit', amount_cents: -c * 3 }), item(3, J0780, 'cash', '2')]),
    expected: [], abstain: [{ rule: 'R4', lines: ['L1'], reason: 'reversed_on_statement' }, { rule: 'R4', lines: ['L2'], reason: 'reversed_on_statement' }], headline_cents: 0 }); }
  add({ id: 'V02', title: 'Difference within unit-price rounding (100 × 0.12 printed 12.40)', snapshot: 'public', holdout: false, tags: ['review', 'arithmetic', 'rounding'],
    bill: B([L(1, { quantity: '100', unit_price_cents: 12, amount_cents: 1240 })]), expected: [], abstain: [{ rule: 'R4', lines: ['L1'], reason: 'unit_price_rounding' }], headline_cents: 0 });
  { const c = J0780.cash_cents!; const lines = [item(1, J0780, 'cash', '2', { amount_cents: c * 3 }), item(2, J1200, 'cash', '1', { amount_cents: J1200.cash_cents! + 2700 })];
    const printed = lines.reduce((s, l) => s + l.amount_cents!, 0);
    add({ id: 'V03', title: 'Printed total already corrects one of two line errors: only the other counts', snapshot: 'public', holdout: false, tags: ['review', 'arithmetic', 'totals'],
      bill: B(lines, { totals: { total_charges_cents: printed - c, adjustments_cents: null, payments_cents: null, balance_due_cents: null } }),
      expected: [{ rule: 'R4', variant: 'line', lines: ['L1'] }, { rule: 'R4', variant: 'line', lines: ['L2'] }, { rule: 'R4', variant: 'subtotal', lines: [] }], abstain: [], headline_cents: 2700 }); }
  { const c = J0780.cash_cents!; const lines = [item(1, J0780, 'cash', '2', { amount_cents: c * 3 })];
    add({ id: 'V04', title: 'Balance already leaves the line excess out: not an amount to ask about', snapshot: 'public', holdout: false, tags: ['review', 'arithmetic', 'totals'],
      bill: B(lines, { totals: { total_charges_cents: c * 3, adjustments_cents: 0, payments_cents: 0, balance_due_cents: c * 2 } }),
      expected: [{ rule: 'R4', variant: 'line', lines: ['L1'] }, { rule: 'R4', variant: 'balance', lines: [] }], abstain: [], headline_cents: 0 }); }
  { const g = J1200.gross_cents!; add({ id: 'V05', title: 'Self-pay balance well below charges, adjustments not printed: cash-price figure withheld', snapshot: 'public', holdout: false, tags: ['review', 'benchmark', 'self_pay'],
    bill: B([item(1, J1200, 'gross')], { totals: { total_charges_cents: g, adjustments_cents: null, payments_cents: null, balance_due_cents: Math.round(g * 0.65) } }),
    expected: [], abstain: [{ rule: 'R6', lines: ['L1'], reason: 'discounts_not_allocable' }], headline_cents: 0 }); }
  add({ id: 'V06', title: 'Negative quantity with unsigned amount (misread reversal): no arithmetic claim', snapshot: 'public', holdout: false, tags: ['review', 'arithmetic', 'ocr'],
    bill: B([L(1, { description: 'REVERSAL SYNTHETIC LINE', quantity: '-1', unit_price_cents: 5000, amount_cents: 5000 })]), expected: [], abstain: [{ rule: 'R4', lines: ['L1'], reason: 'sign_mismatch' }], headline_cents: 0 });
  { const c = J1200.cash_cents!; add({ id: 'V07', title: 'Units charged, reversed and re-billed: unit limit counts only standing units', snapshot: 'public', holdout: false, tags: ['review', 'mue', 'credits'],
    bill: B([item(1, J1200, 'cash', '6'), item(2, J1200, 'cash', '-6', { kind: 'credit', amount_cents: -c * 6 }), item(3, J1200, 'cash', '6')]),
    expected: [], abstain: [{ rule: 'R4', lines: ['L1'], reason: 'reversed_on_statement' }], headline_cents: 0 }); }

  return cases;
}

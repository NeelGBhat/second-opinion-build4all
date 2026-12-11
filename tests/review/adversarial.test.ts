/**
 * Independent adversarial review (2026-12-10). Each test states the CORRECT behaviour; a failing test is an open issue.
 * Fixtures are synthetic. Sample-A variants use the real public snapshot (HCPCS Level II rows only).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { analyze } from '@/lib/engine';
import type { AnalysisResult } from '@/lib/engine/types';
import { ReferenceSnapshot } from '@/lib/schema/reference';
import type { Bill, BillLine } from '@/lib/schema/bill';
import { sampleDraft, SAMPLE_IDS } from '@/lib/samples';
import { applyConfirmations, editLine } from '@/lib/confirm/apply';
import { buildLetter } from '@/lib/letter';
import { tableToBill } from '@/lib/extraction/to-bill';
import type { Cells, ExtractedTable } from '@/lib/extraction/types';
import { classifyCode } from '@/lib/data/licensing';
import { SampleRequest } from '@/lib/api/sample-request';
import { bill, line, testSnapshot } from '../engine/fixtures';

const pub = ReferenceSnapshot.parse(JSON.parse(readFileSync('data/seed/reference-snapshot.json', 'utf8')));
const manifest = JSON.parse(readFileSync('data/seed/manifest.json', 'utf8'));
const expA = JSON.parse(readFileSync('data/samples/A/expected.json', 'utf8'));
const fired = (r: AnalysisResult, rule: string, variant?: string) => r.findings.filter((f) => f.rule === rule && (variant === undefined || f.variant === variant));

/** Sample A exactly as the hero demo confirms it. */
const heroA = (): Bill => applyConfirmations(sampleDraft('A'), expA.confirm);
const L = (b: Bill, id: string) => b.lines.find((l) => l.id === id)!;
const withLines = (b: Bill, extra: BillLine[], totals: Partial<Bill['totals']>): Bill => ({ ...b, lines: [...b.lines, ...extra], totals: { ...b.totals, ...totals } });

describe('hero sample A trace (guard)', () => {
  it('every figure traces to a printed row or a cited MRF row', () => {
    const b = heroA();
    const r = analyze(b, pub);
    expect(r.headline).toEqual({ amount_cents: 10282, line_ids: ['L3'], basis: 'line_arithmetic' });
    const r4 = fired(r, 'R4', 'line')[0];
    expect(L(b, 'L3').provenance.original).toMatchObject({ qty: '2', unit_price: '102.82', amount: '308.46' });
    expect(r4.discrepancy_by_line).toEqual({ L3: 30846 - 2 * 10282 });
    const r6 = Object.fromEntries(fired(r, 'R6').map((f) => [f.line_ids[0], f]));
    expect(r6.L2.amount_cents).toBe(10187 - 6622);
    expect(r6.L2.receipt.reference?.locator).toBe('33771');
    expect(r6.L3.amount_cents).toBe(2 * (10282 - 6684));
    expect(r6.L3.receipt.reference?.locator).toBe('17394');
    for (const loc of ['en', 'es'] as const) {
      const text = buildLetter(b, r, loc);
      expect(text).toContain('$102.82');
      expect(text).not.toMatch(/\$210\.43|\$107\.61|\$174\.78/); // benchmarks never summed or merged with arithmetic
    }
  });
});

describe('ISSUE 1 · reversal-and-rebill: R4 counts an already-reversed line toward the headline', () => {
  it('sample A + full reversal of L3 and a correct re-bill → nothing left to ask about', () => {
    const b0 = heroA();
    const l3 = L(b0, 'L3');
    const credit: BillLine = { ...l3, id: 'L8', kind: 'credit', quantity: '-2', amount_cents: -30846, provenance: { ...l3.provenance, row: 8, original: {} } };
    const rebill: BillLine = { ...l3, id: 'L9', quantity: '2', amount_cents: 20564, provenance: { ...l3.provenance, row: 9, original: {} } };
    // Printed totals reconcile: 4,020.20 − 308.46 + 205.64 = 3,917.38.
    const b = withLines(b0, [credit, rebill], { total_charges_cents: 391738, balance_due_cents: 391738 });
    const r = analyze(b, pub);
    expect(r.headline.amount_cents).toBe(0);
  });
});

describe('ISSUE 2 · sub-cent unit prices are silently rounded, creating an arithmetic "difference"', () => {
  const cells = (c: Partial<Cells>): Cells => ({ date: null, rev: null, code: null, mod: null, description: null, qty: null, unit_price: null, amount: null, ...c });
  const table = (rows: Partial<Cells>[]): ExtractedTable => ({
    headerFound: true, columns: ['date', 'rev', 'code', 'description', 'qty', 'unit_price', 'amount'], hasModifierColumn: false,
    rows: rows.map((c, i) => ({ page: 1, row: i + 1, physicalPage: 1, cells: cells(c), ambiguous: [] })),
    totals: { total_charges: null, adjustments: null, payments: null, balance_due: null }, warnings: [],
  } as ExtractedTable);
  it('5000 × $0.0123 printed $61.50 is correct arithmetic, not $11.50 to ask about', () => {
    const tb = tableToBill(table([{ date: '11/14/2026', rev: '0636', description: 'HEPARIN PER UNIT', qty: '5000', unit_price: '0.0123', amount: '61.50' }]), 'pdf_text');
    const r = analyze(bill(tb.lines), testSnapshot());
    expect(r.headline.amount_cents).toBe(0);
  });
  it('a 2-decimal unit price rounded by the printer is within tolerance (100 × "0.12" vs $12.40 printed)', () => {
    // True unit price $0.124 printed as 0.12: |diff| 40¢ ≤ qty × ½¢ — cannot be distinguished from rounding.
    const r = analyze(bill([line({ id: 'L1', quantity: '100', unit_price_cents: 12, amount_cents: 1240 })]), testSnapshot());
    expect(r.headline.amount_cents).toBe(0);
  });
});

describe('ISSUE 3 · line error already corrected in printed total/balance still counted', () => {
  it('two line errors; total charges already use the corrected L3 → only L5 is in the balance', () => {
    let b = heroA();
    b = editLine(b, 'L5', 'unit_price_cents', 45800); // L5 prints 1 × 458.00 = 485.00 (+$27.00)
    const total = 402020 - 10282; // hospital total uses 2 × 102.82 for L3 but printed 485.00 for L5
    b = { ...b, totals: { ...b.totals, total_charges_cents: total, balance_due_cents: total } };
    const r = analyze(b, pub);
    expect(r.headline.amount_cents).toBeLessThanOrEqual(2700);
  });
  it('balance already excludes the L3 excess (no itemized adjustment) → not an amount to ask about', () => {
    const b = { ...heroA(), totals: { total_charges_cents: 402020, adjustments_cents: 0, payments_cents: 0, balance_due_cents: 402020 - 10282 } };
    const r = analyze(b, pub);
    expect(fired(r, 'R4', 'balance')[0]?.amount_cents).toBe(-10282);
    expect(r.headline.amount_cents).toBe(0);
  });
});

describe('ISSUE 4 · R2 adds units from reversed charges (false MUE question)', () => {
  it('J1200 6 units charged, reversed, re-billed 6 → 6 net units, MUE 8: no R2', () => {
    const base = { code: 'J1200', description: 'DIPHENHYDRAMINE HCL INJ UP TO 50 MG', unit: '50 MG', service_date: '2026-11-14', unit_price_cents: 10187 };
    const b = bill([
      line({ id: 'L1', ...base, quantity: '6', amount_cents: 61122 }),
      line({ id: 'L2', ...base, kind: 'credit', quantity: '-6', amount_cents: -61122 }),
      line({ id: 'L3', ...base, quantity: '6', amount_cents: 61122 }),
    ], { reference_facility_id: 'wthd-fremont', service_from: '2026-11-14', service_to: '2026-11-14' });
    const r = analyze(b, pub);
    expect(fired(r, 'R2')).toHaveLength(0);
  });
});

describe('ISSUE 5 · R6 dollar cards when an account-level discount is visible only in the balance', () => {
  it('sample A with adjustments not itemized and balance at 65% of charges → R6 abstains', () => {
    const b = { ...heroA(), totals: { total_charges_cents: 402020, adjustments_cents: null, payments_cents: null, balance_due_cents: 261313 } };
    const r = analyze(b, pub);
    expect(fired(r, 'R6')).toHaveLength(0);
  });
});

describe('ISSUE 6 · sign-inconsistent line (negative qty, unsigned amount) yields 2× amount headline', () => {
  it('OCR dropped the parentheses on a reversal amount → abstain, not $100 to ask about', () => {
    const tb = tableToBill({
      headerFound: true, columns: ['date', 'description', 'qty', 'unit_price', 'amount'], hasModifierColumn: false,
      rows: [{ page: 1, row: 1, physicalPage: 1, ambiguous: [], cells: { date: '11/14/2026', rev: null, code: null, mod: null, description: 'REVERSAL SALINE', qty: '-1', unit_price: '50.00', amount: '50.00' } }],
      totals: { total_charges: null, adjustments: null, payments: null, balance_due: null }, warnings: [],
    } as unknown as ExtractedTable, 'ocr');
    const r = analyze(bill(tb.lines), testSnapshot());
    expect(r.headline.amount_cents).toBe(0);
  });
});

describe('ISSUE 7 · licensing: CPT-class codes ship in the browser bundle via sample extractions', () => {
  it('client-bundled sample codes are within the manifest allowlist (or explicitly declared)', () => {
    const allowed = new Set<string>(manifest.allowlist.code_classes);
    const offending = SAMPLE_IDS.flatMap((id) => sampleDraft(id).lines.map((l) => l.code).filter((c): c is string => !!c && !allowed.has(classifyCode(c))));
    expect(offending).toEqual([]);
  });
});

describe('guards that held (probed, no issue)', () => {
  it('R1: duplicate-looking repeats with distinct visible modifiers do not fire; hidden modifiers abstain; no dollar figure', () => {
    const s = testSnapshot();
    const a = analyze(bill([line({ id: 'L1', code: 'A4216', modifiers: ['RT'] }), line({ id: 'L2', code: 'A4216', modifiers: ['LT'] })]), s);
    expect(fired(a, 'R1')).toHaveLength(0);
    const h = analyze(bill([line({ id: 'L1', code: 'A4216', modifiers_visible: false }), line({ id: 'L2', code: 'A4216', modifiers_visible: false })]), s);
    expect(fired(h, 'R1')).toHaveLength(0);
    expect(h.unchecked.some((u) => u.rule === 'R1' && u.reason === 'modifiers_not_shown')).toBe(true);
    const d = analyze(bill([line({ id: 'L1', code: 'A4216' }), line({ id: 'L2', code: 'A4216' })]), s);
    expect(fired(d, 'R1')[0].amount_cents).toBeNull();
    expect(d.headline.amount_cents).toBe(0);
  });
  it('payer unknown / insured / professional / inpatient: no cash-price dollars', () => {
    for (const ctx of [{ payer: 'unknown' as const, self_pay_confirmed: false }, { payer: 'insured' as const, self_pay_confirmed: false }]) {
      expect(fired(analyze(applyConfirmations(sampleDraft('A'), { ...expA.confirm, ...ctx }), pub), 'R6')).toHaveLength(0);
    }
    for (const ctx of [{ component: 'professional' as const }, { setting: 'inpatient' as const }]) {
      const r = analyze(applyConfirmations(sampleDraft('A'), { ...expA.confirm, ...ctx }), pub);
      expect([...fired(r, 'R5'), ...fired(r, 'R6'), ...fired(r, 'R2')]).toHaveLength(0);
    }
  });
  it('R5 and R6 on the same line are separate cards; neither enters the headline', () => {
    const b = editLine(editLine(heroA(), 'L2', 'unit_price_cents', 15000), 'L2', 'amount_cents', 15000);
    const r = analyze({ ...b, totals: { ...b.totals, total_charges_cents: null, balance_due_cents: null } }, pub);
    expect(fired(r, 'R5').map((f) => f.amount_cents)).toEqual([15000 - 10187]);
    expect(r.headline.amount_cents).toBe(10282);
  });
  it('MAI 1 is per line; MAI 3 sums the date of service', () => {
    const s = testSnapshot();
    const mai1 = analyze(bill([line({ id: 'L1', code: 'J7120', unit: '1000 ML', quantity: '2' }), line({ id: 'L2', code: 'J7120', unit: '1000 ML', quantity: '2' })]), s);
    expect(fired(mai1, 'R2')).toHaveLength(0);
    const mai3 = analyze(bill([line({ id: 'L1', code: 'J1885', unit: '15 MG', quantity: '5' }), line({ id: 'L2', code: 'J1885', unit: '15 MG', quantity: '4' })]), s);
    expect(fired(mai3, 'R2')[0].line_ids).toEqual(['L1', 'L2']);
  });
  it('/api/analyze request schema rejects free text (description edits, unknown keys)', () => {
    const ctx = { ...expA.confirm };
    delete ctx.line_units; delete ctx.line_kinds;
    expect(SampleRequest.safeParse({ sample: 'A', context: ctx }).success).toBe(true);
    expect(SampleRequest.safeParse({ sample: 'A', context: ctx, edits: [{ line: 'L1', field: 'description', value: 'John Doe' }] }).success).toBe(false);
    expect(SampleRequest.safeParse({ sample: 'A', context: { ...ctx, hospital_name: 'x' } }).success).toBe(false);
  });
});

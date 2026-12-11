import { describe, expect, it } from 'vitest';
import { BillLine, Totals } from '../../lib/schema/bill';
import { classifyKind, parseUsDate, tableToBill } from '../../lib/extraction/to-bill';
import type { Cells, ExtractedTable } from '../../lib/extraction/types';

const cells = (c: Partial<Cells>): Cells => ({ date: null, rev: null, code: null, mod: null, description: null, qty: null, unit_price: null, amount: null, ...c });

function table(rows: Partial<Cells>[], extra: Partial<ExtractedTable> = {}): ExtractedTable {
  return {
    headerFound: true,
    columns: ['date', 'rev', 'code', 'mod', 'description', 'qty', 'unit_price', 'amount'],
    hasModifierColumn: true,
    rows: rows.map((c, i) => ({ page: 1, row: i + 1, physicalPage: 1, cells: cells(c), ambiguous: [] })),
    totals: { total_charges: null, adjustments: null, payments: null, balance_due: null },
    warnings: [],
    ...extra,
  };
}

describe('parseUsDate', () => {
  it('parses strict MM/DD/YYYY to ISO', () => {
    expect(parseUsDate('11/02/2026')).toBe('2026-11-02');
    expect(parseUsDate(' 02/29/2028 ')).toBe('2028-02-29');
  });
  it.each(['02/30/2026', '13/01/2026', '00/10/2026', '1/2/2026', '2026-11-02', '11-02-2026', '11/02/26', '11/O2/2026', '', null])('rejects %s', (s) => {
    expect(parseUsDate(s)).toBeNull();
  });
});

describe('classifyKind', () => {
  it('positive or missing amounts are charges', () => {
    expect(classifyKind(2500, 'DISCOUNT')).toBe('charge');
    expect(classifyKind(0, 'PAYMENT')).toBe('charge');
    expect(classifyKind(null, 'DISCOUNT')).toBe('charge');
  });
  it('negative: payment wording → payment (wins over adjustment wording)', () => {
    expect(classifyKind(-1000, 'PAYMENT - THANK YOU')).toBe('payment');
    expect(classifyKind(-1000, 'INSURANCE PMT')).toBe('payment');
    expect(classifyKind(-1000, 'PAID BY PATIENT')).toBe('payment');
    expect(classifyKind(-1000, 'PAYMENT ADJUSTMENT')).toBe('payment');
  });
  it('negative: adjustment wording → adjustment', () => {
    for (const d of ['SELF-PAY DISCOUNT', 'Contractual adjustment', 'CHARITY CARE', 'WRITE-OFF', 'PROMPT PAY DISC', 'ALLOWANCE', 'FINANCIAL ASSISTANCE', 'COURTESY ADJ']) {
      expect(classifyKind(-2500, d)).toBe('adjustment');
    }
  });
  it('negative: reversal/refund or no recognised wording → credit', () => {
    expect(classifyKind(-1000, 'KETOROLAC REVERSED')).toBe('credit');
    expect(classifyKind(-1000, 'VOID J1885')).toBe('credit');
    expect(classifyKind(-1000, 'REFUND')).toBe('credit');
    expect(classifyKind(-1000, '')).toBe('credit');
  });
});

describe('tableToBill', () => {
  const t = table([
    { date: '11/02/2026', rev: '0636', code: 'J1885', description: 'KETOROLAC TROMETHAMINE 15 MG INJ', qty: '2', unit_price: '102.33', amount: '204.66' },
    { date: '11/03/2026', description: 'SELF-PAY DISCOUNT', amount: '-25.00' },
    { date: '02/30/2026', code: 'A4216', mod: '25 59', description: 'WATER', qty: 'two', unit_price: '1,2.00', amount: '1,234.50' },
    { amount: '5.00' },
  ], { totals: { total_charges: '1,444.16', adjustments: '-25.00', payments: null, balance_due: 'n/a' } });
  const r = tableToBill(t, 'pdf_text');

  it('produces schema-valid lines with ids in reading order', () => {
    expect(r.lines.map((l) => l.id)).toEqual(['L1', 'L2', 'L3', 'L4']);
    for (const l of r.lines) expect(() => BillLine.parse(l)).not.toThrow();
    expect(() => Totals.parse(r.totals)).not.toThrow();
  });

  it('parses money, quantities and dates; negative discount → adjustment', () => {
    expect(r.lines[0]).toMatchObject({ kind: 'charge', service_date: '2026-11-02', revenue_code: '0636', code: 'J1885', quantity: '2', unit_price_cents: 10233, amount_cents: 20466, modifiers: [], modifiers_visible: true });
    expect(r.lines[1]).toMatchObject({ kind: 'adjustment', amount_cents: -2500, code: null, quantity: null, unit_price_cents: null });
    expect(r.lines[2].modifiers).toEqual(['25', '59']);
    expect(r.lines[2].amount_cents).toBe(123450);
  });

  it('keeps empty cells null and never invents a code', () => {
    expect(r.lines[3]).toMatchObject({ service_date: null, revenue_code: null, code: null, quantity: null, unit_price_cents: null, amount_cents: 500, description: '' });
  });

  it('nulls unparseable values and warns, keeping the printed text in provenance', () => {
    expect(r.lines[2]).toMatchObject({ service_date: null, quantity: null, unit_price_cents: null });
    expect(r.lines[2].provenance).toMatchObject({ page: 1, row: 3, source: 'pdf_text', edited: [], original: { date: '02/30/2026', qty: 'two', unit_price: '1,2.00', mod: '25 59' } });
    const codes = r.warnings.map((w) => `${w.code}:${w.row ?? ''}:${w.column}`);
    expect(codes).toEqual(expect.arrayContaining(['unparsed_date:3:date', 'unparsed_quantity:3:qty', 'unparsed_money:3:unit_price', 'missing_description:4:description', 'unparsed_money::balance_due']));
  });

  it('original holds only printed (non-null) fields', () => {
    expect(r.lines[1].provenance.original).toEqual({ date: '11/03/2026', description: 'SELF-PAY DISCOUNT', amount: '-25.00' });
  });

  it('parses totals; printed strings are preserved', () => {
    expect(r.totals).toEqual({ total_charges_cents: 144416, adjustments_cents: -2500, payments_cents: null, balance_due_cents: null });
    expect(r.printedTotals.balance_due).toBe('n/a');
  });

  it('modifiers_visible follows the presence of a MOD column', () => {
    const noMod = tableToBill(table([{ code: 'J1885', description: 'X', amount: '1.00' }], { hasModifierColumn: false }), 'ocr');
    expect(noMod.lines[0]).toMatchObject({ modifiers: [], modifiers_visible: false });
    expect(noMod.lines[0].provenance.source).toBe('ocr');
  });
});

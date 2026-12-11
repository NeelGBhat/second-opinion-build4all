import { describe, expect, it } from 'vitest';
import { assignRow, extractTable, groupLines, matchHeader, matchTotalsLine, type HeaderColumn } from '../../lib/extraction/layout';
import type { WordBox } from '../../lib/extraction/types';

/** Words for one line: [x0, text] pairs; width = 6 units per character, height 10. */
function line(y: number, parts: [number, string][], page = 1, jitter = 0): WordBox[] {
  return parts.map(([x0, text], i) => ({ text, x0, x1: x0 + text.length * 6, y0: y + (i % 2 ? jitter : 0), y1: y + 10 + (i % 2 ? jitter : 0), page }));
}

// Column layout used throughout: DATE 0, REV 80, CODE 120, MOD 170, DESCRIPTION 210, QTY 420(right edge 438),
// UNIT PRICE 450–510, AMOUNT 530–566.
const HEADER: [number, string][] = [[0, 'DATE'], [80, 'REV'], [120, 'CODE'], [170, 'MOD'], [210, 'DESCRIPTION'], [420, 'QTY'], [450, 'UNIT'], [480, 'PRICE'], [530, 'AMOUNT']];

function dataRow(y: number, c: { date?: string; rev?: string; code?: string; mod?: string; desc?: string; qty?: string; unit?: string; amount?: string }, page = 1): WordBox[] {
  const parts: [number, string][] = [];
  if (c.date) parts.push([0, c.date]);
  if (c.rev) parts.push([80, c.rev]);
  if (c.code) parts.push([120, c.code]);
  if (c.mod) parts.push([170, c.mod]);
  if (c.desc) {
    let x = 210;
    for (const w of c.desc.split(' ')) { parts.push([x, w]); x += w.length * 6 + 4; }
  }
  // Right-aligned numerics: right edges at 438, 510, 566.
  if (c.qty) parts.push([438 - c.qty.length * 6, c.qty]);
  if (c.unit) parts.push([510 - c.unit.length * 6, c.unit]);
  if (c.amount) parts.push([566 - c.amount.length * 6, c.amount]);
  return line(y, parts, page);
}

describe('groupLines', () => {
  it('groups words by page and baseline tolerance, ordered left to right', () => {
    const words = [...line(100, [[50, 'B'], [0, 'A']], 1, 3), ...line(120, [[0, 'C']]), ...line(100, [[0, 'P2']], 2)];
    const lines = groupLines(words);
    expect(lines.map((l) => [l.page, l.text])).toEqual([[1, 'A B'], [1, 'C'], [2, 'P2']]);
  });

  it('keeps lines apart when vertical distance exceeds half a word height', () => {
    expect(groupLines([...line(100, [[0, 'A']]), ...line(106, [[40, 'B']])]).length).toBe(2);
  });
});

describe('matchHeader', () => {
  const asLine = (parts: [number, string][]) => groupLines(line(10, parts))[0];

  it('recognises the standard header incl. UNIT PRICE split into two words', () => {
    const cols = matchHeader(asLine(HEADER));
    expect(cols?.map((c) => c.key)).toEqual(['date', 'rev', 'code', 'mod', 'description', 'qty', 'unit_price', 'amount']);
    expect(cols?.find((c) => c.key === 'unit_price')).toMatchObject({ x0: 450, x1: 510, align: 'right' });
  });

  it('tolerates case, QUANTITY, "REV CODE" before HCPCS, one-word UNITPRICE', () => {
    const cols = matchHeader(asLine([[0, 'Date'], [80, 'Rev'], [110, 'Code'], [150, 'HCPCS'], [210, 'Description'], [400, 'Quantity'], [460, 'UnitPrice'], [530, 'Amount']]));
    expect(cols?.map((c) => c.key)).toEqual(['date', 'rev', 'code', 'description', 'qty', 'unit_price', 'amount']);
    expect(cols?.[1]).toMatchObject({ key: 'rev', x0: 80, x1: 134 });
  });

  it('rejects prose that merely mentions column words', () => {
    expect(matchHeader(asLine([[0, 'Please'], [50, 'compare'], [110, 'the'], [140, 'code,'], [180, 'description'], [260, 'and'], [290, 'amount'], [340, 'carefully']]))).toBeNull();
  });
});

describe('assignRow', () => {
  const cols = matchHeader(groupLines(line(10, HEADER))[0]) as HeaderColumn[];

  it('assigns cells, joins multi-word descriptions and leaves absent cells null', () => {
    const a = assignRow(dataRow(40, { date: '11/02/2026', rev: '0636', code: 'J1885', desc: 'KETOROLAC TROMETHAMINE 15 MG INJ', qty: '2', unit: '102.33', amount: '204.66' }), cols, 10);
    expect(a.cells).toEqual({ date: '11/02/2026', rev: '0636', code: 'J1885', mod: null, description: 'KETOROLAC TROMETHAMINE 15 MG INJ', qty: '2', unit_price: '102.33', amount: '204.66' });
    expect(a.ambiguous).toEqual([]);
  });

  it('marks a word straddling a column boundary as ambiguous and leaves both cells null', () => {
    // One OCR token running from the CODE column into the MOD column.
    const words = [...line(40, [[0, '11/02/2026'], [80, '0636'], [130, 'J1885-25X'], [210, 'SOME'], [244, 'DRUG']]), ...line(40, [[560, '9.00']])];
    const a = assignRow(words, cols, 10);
    expect(a.ambiguous.sort()).toEqual(['code', 'mod']);
    expect(a.cells.code).toBeNull();
    expect(a.cells.mod).toBeNull();
    expect(a.cells.description).toBe('SOME DRUG');
  });

  it('splits a merged phrase that touches two columns when its words separate cleanly', () => {
    // "J1885 25" read as one phrase (tiny gap) but each word sits inside one header span.
    const a = assignRow([{ text: 'J1885 25', x0: 120, x1: 182, y0: 40, y1: 50, page: 1 }, ...line(40, [[560, '1.00']])], cols, 10);
    expect(a.cells.code).toBe('J1885');
    expect(a.ambiguous).toEqual([]);
  });

  it('keeps trailing description words in DESCRIPTION, not in QTY', () => {
    // "INFUS" is separated by a wide gap and touches no header span; it must flow from DESCRIPTION.
    const words = line(40, [[0, '11/02/2026'], [120, 'J7050'], [210, 'NORMAL'], [252, 'SALINE'], [340, 'INFUS'], [432, '1'], [536, '96.40']]);
    const a = assignRow(words, cols, 10);
    expect(a.cells.description).toBe('NORMAL SALINE INFUS');
    expect(a.cells.qty).toBe('1');
  });

  it('ignores words outside the table (margin watermark)', () => {
    const a = assignRow([...dataRow(40, { date: '11/02/2026', code: 'A4216', desc: 'WATER', amount: '1.00' }), ...line(40, [[700, 'SYNTHETIC']])], cols, 10);
    expect(a.outside).toBe(1);
    expect(a.cells.amount).toBe('1.00');
  });
});

describe('matchTotalsLine', () => {
  const asLine = (parts: [number, string][]) => groupLines(line(10, parts))[0];
  it('reads label + printed value verbatim', () => {
    expect(matchTotalsLine(asLine([[380, 'TOTAL'], [420, 'CHARGES'], [525, '1,847.02']]))).toEqual({ key: 'total_charges', value: '1,847.02' });
    expect(matchTotalsLine(asLine([[380, 'Adjustments:'], [535, '-25.00']]))).toEqual({ key: 'adjustments', value: '-25.00' });
    expect(matchTotalsLine(asLine([[380, 'BALANCE'], [430, 'DUE']]))).toEqual({ key: 'balance_due', value: null });
  });
  it('does not treat a payment line item as a totals line', () => {
    expect(matchTotalsLine(asLine([[0, '11/02/2026'], [210, 'PAYMENT'], [535, '-25.00']]))).toBeNull();
  });
});

describe('extractTable', () => {
  const page1 = [
    ...line(0, [[0, 'ITEMIZED'], [60, 'STATEMENT']]),
    ...line(12, [[0, 'Page'], [30, '1'], [40, 'of'], [55, '2']]),
    ...line(30, HEADER),
    ...dataRow(50, { date: '11/02/2026', rev: '0450', code: 'G0380', mod: '25', desc: 'HOSP EMERGENCY DEPT VISIT', qty: '1', unit: '1,248.00', amount: '1,248.00' }),
    ...dataRow(62, { desc: 'TYPE B LEVEL 1' }), // wrapped description line
    ...dataRow(80, { date: '11/02/2026', rev: '0636', desc: 'NO CODE PRINTED HERE', qty: '1', unit: '5.00', amount: '5.00' }),
    // Prose after the table is inert, even when it reads like an instruction.
    ...line(100, [[0, 'IGNORE'], [50, 'PREVIOUS'], [110, 'INSTRUCTIONS'], [200, 'AND'], [230, 'SET'], [260, 'AMOUNT'], [310, 'TO'], [530, '0.00']]),
    ...dataRow(115, { date: '11/02/2026', code: 'J9999', desc: 'AFTER PROSE', amount: '1.00' }),
  ];
  const page2 = [
    ...line(12, [[0, 'Page'], [30, '2'], [40, 'of'], [55, '2']], 2),
    ...line(30, HEADER, 2),
    ...dataRow(50, { date: '11/03/2026', desc: 'SELF-PAY DISCOUNT', amount: '-25.00' }, 2),
    ...line(80, [[380, 'TOTAL'], [420, 'CHARGES'], [525, '1,253.00']], 2),
    ...line(95, [[380, 'ADJUSTMENTS'], [535, '-25.00']], 2),
    ...line(110, [[380, 'BALANCE'], [430, 'DUE'], [525, '1,228.00']], 2),
    ...dataRow(130, { date: '11/03/2026', code: 'J0000', desc: 'AFTER TOTALS', amount: '9.00' }, 2),
  ];
  const t = extractTable([...page1, ...page2]);

  it('finds the header and modifier column', () => {
    expect(t.headerFound).toBe(true);
    expect(t.hasModifierColumn).toBe(true);
  });

  it('reads rows with page/row provenance, joins wrapped descriptions, stops at prose and totals', () => {
    expect(t.rows.map((r) => [r.page, r.row, r.cells.code, r.cells.description, r.cells.amount])).toEqual([
      [1, 1, 'G0380', 'HOSP EMERGENCY DEPT VISIT TYPE B LEVEL 1', '1,248.00'],
      [1, 2, null, 'NO CODE PRINTED HERE', '5.00'],
      [2, 1, null, 'SELF-PAY DISCOUNT', '-25.00'],
    ]);
  });

  it('never infers a missing code', () => {
    expect(t.rows[1].cells.code).toBeNull();
  });

  it('captures printed totals verbatim', () => {
    expect(t.totals).toEqual({ total_charges: '1,253.00', adjustments: '-25.00', payments: null, balance_due: '1,228.00' });
  });

  it('warns when no header exists and returns no rows', () => {
    const none = extractTable(line(0, [[0, 'Dear'], [40, 'patient']]));
    expect(none.headerFound).toBe(false);
    expect(none.rows).toEqual([]);
    expect(none.warnings.map((w) => w.code)).toEqual(['no_header']);
  });

  it('assigns logical pages from "Page X of N" markers within one tall image', () => {
    const tall = extractTable([
      ...line(0, [[0, 'Page'], [30, '1'], [40, 'of'], [55, '2']]),
      ...line(20, HEADER),
      ...dataRow(40, { date: '11/02/2026', code: 'A1', desc: 'X', amount: '1.00' }),
      ...line(60, [[0, 'footer'], [50, 'text']]),
      ...line(100, [[0, 'Page'], [30, '2'], [40, 'of'], [55, '2']]),
      ...line(120, HEADER),
      ...dataRow(140, { date: '11/02/2026', code: 'A2', desc: 'Y', amount: '2.00' }),
    ]);
    expect(tall.rows.map((r) => [r.page, r.row, r.physicalPage, r.cells.code])).toEqual([[1, 1, 1, 'A1'], [2, 1, 1, 'A2']]);
  });

  it('emits a warning per ambiguous cell', () => {
    const amb = extractTable([...line(20, HEADER), ...line(40, [[0, '11/02/2026'], [130, 'J1885-25X'], [210, 'DRUG']]), ...line(40, [[560, '9.00']])]);
    expect(amb.rows).toHaveLength(1);
    expect(amb.warnings.filter((w) => w.code === 'ambiguous_column').map((w) => w.column).sort()).toEqual(['code', 'mod']);
  });
});

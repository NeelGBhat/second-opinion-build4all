import { describe, expect, it } from 'vitest';
import { extractTable, mergeWords, quantityCells, quantityStrips } from '../../lib/extraction/layout';
import type { WordBox } from '../../lib/extraction/types';

/** Same geometry as layout.test.ts: 6 units per character, height 10; QTY right edge at 438. */
const w = (x0: number, text: string, y: number, page = 1): WordBox => ({ text, x0, x1: x0 + text.length * 6, y0: y, y1: y + 10, page });
const HEADER = [w(0, 'DATE', 100), w(80, 'REV', 100), w(120, 'CODE', 100), w(210, 'DESCRIPTION', 100), w(420, 'QTY', 100), w(450, 'UNIT', 100), w(480, 'PRICE', 100), w(530, 'AMOUNT', 100)];
/** A row as first-pass OCR returns it when it drops the lone quantity digit. */
const rowNoQty = (y: number, code: string, desc: string, unit: string, amount: string) =>
  [w(0, '11/14/2026', y), w(80, '0636', y), w(120, code, y), w(210, desc, y), w(510 - unit.length * 6, unit, y), w(566 - amount.length * 6, amount, y)];
const TOTALS = [w(400, 'TOTAL', 200), w(436, 'CHARGES', 200), w(530, '330.33', 200)];

describe('quantityStrips', () => {
  it('returns the QTY column band between the header and the totals block, per page', () => {
    const words = [...HEADER, ...rowNoQty(120, 'J1200', 'DRUG A', '101.87', '101.87'), ...rowNoQty(140, 'J0780', 'DRUG B', '102.82', '205.64'), ...TOTALS];
    const [s] = quantityStrips(words);
    expect(s.page).toBe(1);
    // Right-aligned column: band ends just past the header's right edge and starts left of it.
    expect(s.x1).toBeGreaterThanOrEqual(438);
    expect(s.x1).toBeLessThan(450); // never reaches UNIT PRICE
    expect(s.x0).toBeLessThan(420);
    expect(s.x0).toBeGreaterThan(210 + 'DESCRIPTION'.length * 6); // never reaches back over the description header
    expect(s.y0).toBeGreaterThanOrEqual(110); // below the header
    expect(s.y1).toBeLessThanOrEqual(200); // above TOTAL CHARGES
  });

  it('returns nothing without a header or without a QTY column', () => {
    expect(quantityStrips(rowNoQty(120, 'J1200', 'DRUG A', '101.87', '101.87'))).toEqual([]);
    expect(quantityStrips([...HEADER.filter((h) => h.text !== 'QTY'), ...rowNoQty(120, 'J1200', 'X', '1.00', '1.00')])).toEqual([]);
  });
});

describe('quantityCells', () => {
  it('returns one cell per table row whose QTY cell is empty, aligned to that row, and skips filled rows and totals', () => {
    const words = [...HEADER, ...rowNoQty(120, 'J1200', 'DRUG A', '101.87', '101.87'), ...rowNoQty(140, 'J0780', 'DRUG B', '102.82', '205.64'), w(432, '1', 160), ...rowNoQty(160, 'J2405', 'DRUG C', '24.87', '24.87'), ...TOTALS];
    const cells = quantityCells(words);
    expect(cells).toHaveLength(2);
    const [strip] = quantityStrips(words);
    for (const [c, y] of cells.map((c, i) => [c, [120, 140][i]] as const)) {
      expect(c.x0).toBe(strip.x0);
      expect(c.x1).toBe(strip.x1);
      expect(c.y0).toBeLessThan(y);
      expect(c.y1).toBeGreaterThan(y + 10);
      expect(c.y1 - c.y0).toBeLessThanOrEqual(20); // one row plus padding, not the ~88-high band
    }
  });

  it('caps the number of re-reads per page', () => {
    const rows = Array.from({ length: 80 }, (_, i) => rowNoQty(120 + i * 14, 'J1200', 'D', '1.00', '1.00')).flat();
    expect(quantityCells([...HEADER, ...rows]).length).toBeLessThanOrEqual(60);
  });
});

describe('mergeWords', () => {
  const strip = { page: 1, x0: 400, y0: 112, x1: 444, y1: 198 };
  const base = [...HEADER, ...rowNoQty(120, 'J1200', 'DRUG A', '101.87', '101.87'), ...rowNoQty(140, 'J0780', 'DRUG B', '102.82', '205.64'), ...TOTALS];

  it('adds second-pass numbers the first pass missed, so the table gets its quantities', () => {
    const merged = mergeWords(base, [w(432, '1', 120), w(432, '2', 140)], [strip]);
    const t = extractTable(merged);
    expect(t.rows.map((r) => r.cells.qty)).toEqual(['1', '2']);
  });

  it('never replaces or duplicates a word the first pass already read', () => {
    const withQty = [...base, w(432, '1', 120)];
    const merged = mergeWords(withQty, [w(431, '7', 121)], [strip]);
    expect(merged.filter((x) => x.y0 >= 118 && x.y0 <= 123 && x.x0 > 400 && x.x1 < 445).map((x) => x.text)).toEqual(['1']);
  });

  it('keeps only number-shaped tokens inside the strip (no letters forced into digits, nothing outside)', () => {
    const merged = mergeWords(base, [w(426, '1O', 120), w(300, '5', 140), w(432, '(1)', 140)], [strip]);
    const added = merged.filter((x) => !base.includes(x)).map((x) => x.text);
    expect(added).toEqual(['(1)']);
  });

  it('marks added words with their own confidence so low-confidence cells are still flagged', () => {
    const merged = mergeWords(base, [{ ...w(432, '2', 140), confidence: 41 }], [strip]);
    expect(merged.find((x) => x.text === '2' && x.y0 === 140)?.confidence).toBe(41);
  });
});

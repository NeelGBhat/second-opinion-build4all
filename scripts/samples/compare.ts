/**
 * Field-level comparison of extracted lines against a sample spec (ground truth = the printed
 * strings in spec.json). Rows are aligned by (page, row-on-page), never by content.
 * Measures transcription only; says nothing about rule/engine results.
 */
import type { BillLine } from '../../lib/schema/bill';
import { parseMoneyToCents } from '../../lib/schema/money';
import type { TotalsKey } from '../../lib/extraction/types';
import { paginate, type SampleRow, type SampleSpec } from './spec';

export const COMPARED_FIELDS = ['code', 'date', 'qty', 'unit_price', 'amount', 'rev', 'mod', 'description'] as const;
export type ComparedField = (typeof COMPARED_FIELDS)[number];

export interface FieldStats { compared: number; exact: number; nulls: number; mismatches: { page: number; row: number; expected: string | null; got: string | null }[] }

export interface Comparison {
  expectedRows: number;
  extractedRows: number;
  alignedRows: number;
  dropped: { page: number; row: number }[];
  extra: { page: number; row: number }[];
  fields: Record<ComparedField, FieldStats>;
  totals: Record<TotalsKey, { expected: string | null; got: string | null; exact: boolean }>;
}

const blankToNull = (s: string | null | undefined) => (s == null || s.trim() === '' ? null : s);

/** Printed value as extracted, or null. Money fields compare in cents. */
function extractedValue(l: BillLine, f: ComparedField): string | null {
  const o = l.provenance.original;
  if (f === 'mod') return blankToNull(o.mod);
  return blankToNull(o[f]);
}

function same(f: ComparedField, expected: string | null, got: string | null): boolean {
  if (f === 'unit_price' || f === 'amount') {
    if (expected === null || got === null) return expected === got;
    return parseMoneyToCents(expected) !== null && parseMoneyToCents(expected) === parseMoneyToCents(got);
  }
  return expected === got;
}

export function compareToSpec(spec: SampleSpec, lines: BillLine[], printedTotals: Record<TotalsKey, string | null>): Comparison {
  const expected = new Map<string, { page: number; row: number; r: SampleRow }>();
  paginate(spec).forEach((rows, p) => rows.forEach((r, i) => expected.set(`${p + 1}:${i + 1}`, { page: p + 1, row: i + 1, r })));
  const got = new Map<string, BillLine>();
  for (const l of lines) got.set(`${l.provenance.page}:${l.provenance.row}`, l);

  const fields = Object.fromEntries(COMPARED_FIELDS.map((f) => [f, { compared: 0, exact: 0, nulls: 0, mismatches: [] } as FieldStats])) as Record<ComparedField, FieldStats>;
  const dropped: { page: number; row: number }[] = [];
  let aligned = 0;
  for (const [key, e] of expected) {
    const l = got.get(key);
    if (!l) { dropped.push({ page: e.page, row: e.row }); continue; }
    aligned++;
    for (const f of COMPARED_FIELDS) {
      const exp = blankToNull(e.r[f]);
      const val = extractedValue(l, f);
      const s = fields[f];
      s.compared++;
      if (same(f, exp, val)) s.exact++;
      else {
        if (val === null) s.nulls++;
        s.mismatches.push({ page: e.page, row: e.row, expected: exp, got: val });
      }
    }
  }
  const extra = [...got.keys()].filter((k) => !expected.has(k)).map((k) => { const [page, row] = k.split(':').map(Number); return { page, row }; });
  const totals = {} as Comparison['totals'];
  for (const k of ['total_charges', 'adjustments', 'payments', 'balance_due'] as const) {
    const exp = blankToNull(spec.totals[k] ?? null);
    const g = printedTotals[k];
    totals[k] = { expected: exp, got: g, exact: exp === g };
  }
  return { expectedRows: expected.size, extractedRows: lines.length, alignedRows: aligned, dropped, extra, fields, totals };
}

export function rate(s: FieldStats): number {
  return s.compared ? s.exact / s.compared : 0;
}

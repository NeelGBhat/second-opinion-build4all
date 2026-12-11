import type { AnalysisResult } from '../engine/types';
import type { BillLine } from '../schema/bill';

const PRICE_RULES = new Set(['R5', 'R6', 'R9']);

/**
 * What the engine concluded about one line, reduced to the marks a person would make on paper:
 * yellow = ask (R4 arithmetic or another question), green = the line's arithmetic checks out,
 * pink = no price comparison could be made. Derived only from engine output; never hand-placed.
 */
export type LineMarks = { arithmetic: 'ask' | 'ok' | null; askCents: number | null; question: boolean; priceUnchecked: boolean };

export function marksFor(r: AnalysisResult, line: BillLine): LineMarks {
  const on = (ids: string[]) => ids.includes(line.id);
  const r4f = r.findings.find((f) => f.rule === 'R4' && on(f.line_ids));
  const r4 = !!r4f;
  const r4Unchecked = r.unchecked.some((u) => u.rule === 'R4' && on(u.line_ids));
  return {
    arithmetic: r4 ? 'ask' : r4Unchecked || line.kind !== 'charge' ? null : 'ok',
    askCents: r4f && r4f.line_ids.length === 1 ? r4f.amount_cents : null,
    question: r.findings.some((f) => f.classification === 'supply_question' && on(f.line_ids)),
    priceUnchecked: r.unchecked.some((u) => PRICE_RULES.has(u.rule) && on(u.line_ids)),
  };
}

/** Quantity × unit price in cents, half-up, for the margin arithmetic shown beside a line. */
export function lineProduct(line: BillLine): number | null {
  if (line.unit_price_cents === null || line.quantity === null) return null;
  const q = Number(line.quantity);
  return Number.isFinite(q) ? Math.round(q * line.unit_price_cents) : null;
}

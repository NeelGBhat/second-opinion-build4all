/**
 * Search the hospital's published price rows that ship with the site (HCPCS Level II only).
 * Pure: the same query on the same rows always returns the same groups, in code order.
 */
import type { HospitalItem } from './schema/reference';

export type PriceRow = Pick<HospitalItem, 'description' | 'drug_unit' | 'drug_unit_type' | 'gross_cents' | 'cash_cents' | 'source_lines'>;
export type PriceGroup = { code: string; rows: PriceRow[] };
export type PriceSearch = { groups: PriceGroup[]; codes: number };

const CODE = /^[A-Z]\d{4}$/;
export const MIN_QUERY = 2;

const rowKey = (r: HospitalItem) => `${r.description}|${r.drug_unit ?? ''}|${r.drug_unit_type ?? ''}|${r.gross_cents ?? ''}|${r.cash_cents ?? ''}`;

/** A full code matches that code only. Anything else must match every word against the code and description. */
export function searchPrices(items: readonly HospitalItem[], query: string, maxCodes = 8): PriceSearch {
  const q = query.trim().toUpperCase();
  if (q.length < MIN_QUERY) return { groups: [], codes: 0 };
  const words = q.split(/[\s,]+/).filter(Boolean);
  const hit = CODE.test(q)
    ? (r: HospitalItem) => r.hcpcs === q
    : (r: HospitalItem) => { const hay = `${r.hcpcs} ${r.description.toUpperCase()}`; return words.every((w) => hay.includes(w)); };

  const byCode = new Map<string, Map<string, PriceRow>>();
  for (const r of items) {
    if (!hit(r)) continue;
    const rows = byCode.get(r.hcpcs) ?? new Map<string, PriceRow>();
    // The file repeats a row once per payer; identical description, unit and prices are one row here.
    if (!rows.has(rowKey(r))) rows.set(rowKey(r), { description: r.description, drug_unit: r.drug_unit, drug_unit_type: r.drug_unit_type, gross_cents: r.gross_cents, cash_cents: r.cash_cents, source_lines: r.source_lines });
    byCode.set(r.hcpcs, rows);
  }
  const groups = [...byCode.entries()].sort(([a], [b]) => a.localeCompare(b))
    .map(([code, rows]) => ({ code, rows: [...rows.values()].sort((a, b) => a.description.localeCompare(b.description) || (a.gross_cents ?? 0) - (b.gross_cents ?? 0)) }));
  return { groups: groups.slice(0, maxCodes), codes: groups.length };
}

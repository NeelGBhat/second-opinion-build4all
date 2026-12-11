/**
 * Confirm-stage suggestions. Never applied silently: the Confirm screen shows each suggestion with the text it
 * came from and the patient accepts or edits it. Only a single, unambiguous dose in the description qualifies.
 */
import type { Bill } from '../schema/bill';

const DOSE = /(?:\b(?:UP TO|PER)\s+)?(\d+(?:\.\d+)?)\s*(MG|MCG|ML|CC|G|GM|UNITS?|IU)\b/gi;
const CANON: Record<string, string> = { MG: 'MG', MCG: 'MCG', ML: 'ML', CC: 'ML', G: 'G', GM: 'G', UNIT: 'UNITS', UNITS: 'UNITS', IU: 'IU' };

export type UnitSuggestion = { unit: string; matched: string };

export function suggestUnit(description: string | null): UnitSuggestion | null {
  if (!description) return null;
  if (/\d\s*(MG|MCG|G|UNITS?)\s*\/\s*\d*\s*(ML|CC|L)\b/i.test(description)) return null; // concentrations need a person
  const hits = [...description.matchAll(DOSE)];
  if (hits.length === 0) return null;
  const units = new Set(hits.map((m) => `${Number(m[1])} ${CANON[m[2].toUpperCase()]}`));
  if (units.size !== 1) return null;
  return { unit: [...units][0], matched: hits[0][0].trim().toUpperCase() };
}

/** Suggestions for coded lines with no confirmed unit. */
export function suggestUnits(bill: Bill): Record<string, UnitSuggestion> {
  const out: Record<string, UnitSuggestion> = {};
  for (const l of bill.lines) {
    if (!l.code || l.unit) continue;
    const s = suggestUnit(l.description);
    if (s) out[l.id] = s;
  }
  return out;
}

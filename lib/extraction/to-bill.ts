/**
 * ExtractedTable → BillLine[] + Totals. Values are parsed strictly; anything that does not parse
 * becomes null with a warning. Printed strings are kept verbatim in provenance.original.
 */
import type { BillLine, LineKind, Totals } from '../schema/bill';
import { parseMoneyToCents, parseQuantity } from '../schema/money';
import type { ColumnKey, ExtractedTable, ExtractionSource, ExtractionWarning, TotalsKey } from './types';

/** Strict MM/DD/YYYY → YYYY-MM-DD; invalid calendar dates and other formats → null. */
export function parseUsDate(input: string | null | undefined): string | null {
  if (input == null) return null;
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(input.trim());
  if (!m) return null;
  const [, mm, dd, yyyy] = m;
  const month = Number(mm);
  const day = Number(dd);
  const year = Number(yyyy);
  if (month < 1 || month > 12 || day < 1 || year < 1900 || year > 2100) return null;
  const d = new Date(Date.UTC(year, month - 1, day));
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) return null;
  return `${yyyy}-${mm}-${dd}`;
}

const PAYMENT_WORDS = /\b(payments?|paid|pmt)\b/i;
const ADJUSTMENT_WORDS = /\b(adj(ustment)?s?|contractual|discount(s|ed)?|write[- ]?offs?|allowances?|charity|financial assistance|courtesy|prompt pay|self[- ]pay disc)\b/i;

/**
 * Default kind (the Confirm screen lets the person change it). Engine semantics:
 * charge = positive service line; credit = reversal of a charge (counts toward total charges);
 * adjustment = discount/contractual/write-off etc. and payment — neither is part of total charges.
 * Negative lines: payment wording wins, then adjustment wording, otherwise credit.
 */
export function classifyKind(amountCents: number | null, description: string): LineKind {
  if (amountCents === null || amountCents >= 0) return 'charge';
  if (PAYMENT_WORDS.test(description)) return 'payment';
  if (ADJUSTMENT_WORDS.test(description)) return 'adjustment';
  return 'credit';
}

const ORIGINAL_FIELDS: ColumnKey[] = ['date', 'rev', 'code', 'mod', 'description', 'qty', 'unit_price', 'amount'];

export interface ToBillResult {
  lines: BillLine[];
  totals: Totals;
  /** Totals exactly as printed. */
  printedTotals: Record<TotalsKey, string | null>;
  warnings: ExtractionWarning[];
}

export function tableToBill(table: ExtractedTable, source: ExtractionSource): ToBillResult {
  const warnings: ExtractionWarning[] = [];
  const lines: BillLine[] = table.rows.map((r, i) => {
    const c = r.cells;
    const at = { page: r.page, row: r.row };
    const service_date = parseUsDate(c.date);
    if (c.date !== null && service_date === null) {
      warnings.push({ code: 'unparsed_date', message: `Date "${c.date}" on page ${r.page}, row ${r.row} is not a valid MM/DD/YYYY date.`, ...at, column: 'date', text: c.date });
    }
    const quantity = parseQuantity(c.qty);
    if (c.qty !== null && quantity === null) {
      warnings.push({ code: 'unparsed_quantity', message: `Quantity "${c.qty}" on page ${r.page}, row ${r.row} could not be read as a number.`, ...at, column: 'qty', text: c.qty });
    }
    const money = (key: 'unit_price' | 'amount'): number | null => {
      const v = parseMoneyToCents(c[key]);
      if (c[key] !== null && v === null) {
        warnings.push({ code: 'unparsed_money', message: `Amount "${c[key]}" on page ${r.page}, row ${r.row} could not be read as money.`, ...at, column: key, text: c[key] ?? undefined });
      }
      return v;
    };
    let unit_price_cents = money('unit_price');
    if (c.unit_price !== null && /\.\d{3,}\s*\)?$/.test(c.unit_price.trim())) {
      // A price like 0.0123 cannot be held in whole cents; rounding it would invent an arithmetic difference.
      warnings.push({ code: 'sub_cent_price', message: `Unit price "${c.unit_price}" on page ${r.page}, row ${r.row} has fractions of a cent; it was left empty for you to check.`, ...at, column: 'unit_price', text: c.unit_price });
      unit_price_cents = null;
    }
    const amount_cents = money('amount');
    const description = c.description ?? '';
    if (c.description === null) {
      warnings.push({ code: 'missing_description', message: `No description was read on page ${r.page}, row ${r.row}.`, ...at, column: 'description' });
    }
    const original: Record<string, string> = {};
    for (const k of ORIGINAL_FIELDS) if (c[k] !== null) original[k] = c[k]!;
    return {
      id: `L${i + 1}`,
      kind: classifyKind(amount_cents, description),
      service_date,
      revenue_code: c.rev,
      code: c.code,
      charge_code: null,
      modifiers: c.mod ? c.mod.split(/[\s,]+/).filter(Boolean) : [],
      modifiers_visible: table.hasModifierColumn,
      description,
      quantity,
      unit: null,
      unit_price_cents,
      amount_cents,
      provider_scope: null,
      encounter: null,
      provenance: { page: r.page, row: r.row, original, source, edited: [] },
    };
  });

  const totalMoney = (key: TotalsKey): number | null => {
    const printed = table.totals[key];
    const v = parseMoneyToCents(printed);
    if (printed !== null && v === null) {
      warnings.push({ code: 'unparsed_money', message: `The printed ${key.replace('_', ' ')} "${printed}" could not be read as money.`, column: key, text: printed });
    }
    return v;
  };
  const totals: Totals = {
    total_charges_cents: totalMoney('total_charges'),
    adjustments_cents: totalMoney('adjustments'),
    payments_cents: totalMoney('payments'),
    balance_due_cents: totalMoney('balance_due'),
  };
  return { lines, totals, printedTotals: { ...table.totals }, warnings };
}

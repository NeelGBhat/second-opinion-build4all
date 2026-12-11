import { z } from 'zod';

/**
 * Confirmed-bill contract. Every field that a patient might not know is nullable / "unknown".
 * No patient identifiers exist in this schema by design.
 */

export const IsoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD');
export const Cents = z.int();
export const Quantity = z.string().regex(/^-?\d+(\.\d+)?$/);

export const LineKind = z.enum(['charge', 'credit', 'adjustment', 'payment']);
export type LineKind = z.infer<typeof LineKind>;

export const Provenance = z.object({
  page: z.int().positive().nullable(),
  row: z.int().positive().nullable(),
  /** Printed strings exactly as read (OCR/text/manual), kept to compare with normalized values. */
  original: z.record(z.string(), z.string()).default({}),
  /** How the row entered: cached sample extraction, live PDF text, live OCR, manual entry. */
  source: z.enum(['sample_cache', 'pdf_text', 'ocr', 'manual', 'local_vision']).default('manual'),
  /** Fields the person changed on the Confirm screen. */
  edited: z.array(z.string()).default([]),
});
export type Provenance = z.infer<typeof Provenance>;

export const BillLine = z.object({
  /** Stable opaque id, e.g. "L3". Never derived from content. */
  id: z.string().regex(/^L\d+$/),
  kind: LineKind,
  service_date: IsoDate.nullable(),
  revenue_code: z.string().nullable(),
  /** HCPCS / CPT code as printed; null if absent. Never inferred. */
  code: z.string().nullable(),
  /** Hospital chargemaster number if printed. */
  charge_code: z.string().nullable().default(null),
  modifiers: z.array(z.string()).default([]),
  /** Whether the document has a modifier column at all. False → "no modifier" is unknown, not empty. */
  modifiers_visible: z.boolean().default(false),
  description: z.string(),
  quantity: Quantity.nullable(),
  /** Printed unit label, e.g. "EA", "15 MG". */
  unit: z.string().nullable().default(null),
  unit_price_cents: Cents.nullable(),
  amount_cents: Cents.nullable(),
  /** Same-provider scope if known (e.g. a department/provider group printed on the bill). */
  provider_scope: z.string().nullable().default(null),
  encounter: z.string().nullable().default(null),
  provenance: Provenance,
});
export type BillLine = z.infer<typeof BillLine>;

export const Totals = z.object({
  /** Printed sum of charges ("Total charges"). */
  total_charges_cents: Cents.nullable(),
  /** Printed total of adjustments/discounts/credits as a negative number. */
  adjustments_cents: Cents.nullable(),
  /** Printed payments as a negative number. */
  payments_cents: Cents.nullable(),
  /** Printed "Balance due" / "Amount you owe". */
  balance_due_cents: Cents.nullable(),
});
export type Totals = z.infer<typeof Totals>;

export const Bill = z.object({
  schema_version: z.literal(1),
  /** Hospital named on the bill (free text) and the reference facility the person confirmed it matches. */
  hospital_name: z.string().nullable(),
  reference_facility_id: z.string().nullable(),
  setting: z.enum(['outpatient', 'inpatient', 'unknown']),
  component: z.enum(['facility', 'professional', 'unknown']),
  payer: z.enum(['self_pay', 'insured', 'unknown']),
  /** True only when the person explicitly confirmed they are paying without insurance. */
  self_pay_confirmed: z.boolean(),
  service_from: IsoDate.nullable(),
  service_to: IsoDate.nullable(),
  admit_date: IsoDate.nullable(),
  discharge_date: IsoDate.nullable(),
  statement_type: z.enum(['itemized', 'summary', 'unknown']),
  /** Whether every page/line of the statement is present. */
  completeness: z.enum(['complete', 'partial', 'unknown']),
  totals: Totals,
  lines: z.array(BillLine).max(400),
});
export type Bill = z.infer<typeof Bill>;

export function emptyBill(): Bill {
  return {
    schema_version: 1, hospital_name: null, reference_facility_id: null, setting: 'unknown', component: 'unknown',
    payer: 'unknown', self_pay_confirmed: false, service_from: null, service_to: null, admit_date: null, discharge_date: null,
    statement_type: 'unknown', completeness: 'unknown',
    totals: { total_charges_cents: null, adjustments_cents: null, payments_cents: null, balance_due_cents: null },
    lines: [],
  };
}

export function nextLineId(lines: Pick<BillLine, 'id'>[]): string {
  const max = lines.reduce((m, l) => Math.max(m, Number(l.id.slice(1)) || 0), 0);
  return `L${max + 1}`;
}

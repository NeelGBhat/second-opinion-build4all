/** Synthetic sample spec (data/samples/<id>/spec.json). Printed strings are rendered verbatim. */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { z } from 'zod';

const Printed = z.string();

export const SampleRow = z.object({
  date: Printed,
  rev: Printed,
  code: Printed,
  mod: Printed.default(''),
  description: Printed,
  qty: Printed,
  unit_price: Printed,
  amount: Printed,
});
export type SampleRow = z.infer<typeof SampleRow>;

export const SampleSpec = z.object({
  id: z.string().regex(/^[A-Za-z0-9_-]+$/),
  title_en: z.string(),
  facility_label: z.string().min(1),
  statement_period: z.object({ from: Printed, to: Printed }),
  payer_label: z.string().min(1),
  show_modifiers: z.boolean().default(false),
  rows: z.array(SampleRow).min(1).max(120),
  totals: z.object({
    total_charges: Printed.nullable().optional(),
    adjustments: Printed.nullable().optional(),
    payments: Printed.nullable().optional(),
    balance_due: Printed.nullable().optional(),
  }),
  rows_per_page: z.number().int().min(1).max(24).default(18),
});
export type SampleSpec = z.infer<typeof SampleSpec>;

export const SAMPLES_DIR = path.join(process.cwd(), 'data', 'samples');

export function loadSpec(id: string): { spec: SampleSpec; raw: string; dir: string } {
  const dir = path.join(SAMPLES_DIR, id);
  const raw = readFileSync(path.join(dir, 'spec.json'), 'utf8');
  return { spec: SampleSpec.parse(JSON.parse(raw)), raw, dir };
}

/** Rows split into pages exactly as the renderer prints them. */
export function paginate(spec: SampleSpec): SampleRow[][] {
  const pages: SampleRow[][] = [];
  for (let i = 0; i < spec.rows.length; i += spec.rows_per_page) pages.push(spec.rows.slice(i, i + spec.rows_per_page));
  return pages;
}

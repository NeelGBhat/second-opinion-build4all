/**
 * Constrained request for server-side analysis of the bundled SYNTHETIC samples only (demo + parity checks).
 * No free text is accepted: only a sample id, enumerated context, ISO dates and numeric/enumerated line edits.
 */
import { z } from 'zod';
import { analyze } from '../engine';
import type { AnalysisResult } from '../engine/types';
import type { ReferenceSnapshot } from '../schema/reference';
import { applyConfirmations, editLine } from '../confirm/apply';
import { SAMPLE_IDS, sampleDraft } from '../samples';

const Iso = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const Context = z.strictObject({
  reference_facility_id: z.enum(['wthd-fremont']).nullable(),
  setting: z.enum(['outpatient', 'inpatient', 'unknown']),
  component: z.enum(['facility', 'professional', 'unknown']),
  payer: z.enum(['self_pay', 'insured', 'unknown']),
  self_pay_confirmed: z.boolean(),
  completeness: z.enum(['complete', 'partial', 'unknown']),
  service_from: Iso.nullable(),
  service_to: Iso.nullable(),
});
const LineId = z.string().regex(/^L\d{1,3}$/);
const Edit = z.discriminatedUnion('field', [
  z.strictObject({ line: LineId, field: z.literal('quantity'), value: z.string().regex(/^-?\d{1,6}(\.\d{1,4})?$/).nullable() }),
  z.strictObject({ line: LineId, field: z.literal('unit_price_cents'), value: z.int().min(-100_000_000).max(100_000_000).nullable() }),
  z.strictObject({ line: LineId, field: z.literal('amount_cents'), value: z.int().min(-100_000_000).max(100_000_000).nullable() }),
  z.strictObject({ line: LineId, field: z.literal('unit'), value: z.string().regex(/^\d{1,5}(\.\d{1,3})? (MG|MCG|ML|G|UNITS|IU|EA)$/).nullable() }),
  z.strictObject({ line: LineId, field: z.literal('kind'), value: z.enum(['charge', 'credit', 'adjustment', 'payment']) }),
  z.strictObject({ line: LineId, field: z.literal('service_date'), value: Iso.nullable() }),
]);
export const SampleRequest = z.strictObject({
  sample: z.enum(SAMPLE_IDS),
  context: Context,
  edits: z.array(Edit).max(50).default([]),
});
export type SampleRequest = z.infer<typeof SampleRequest>;

export function analyzeSample(req: SampleRequest, snapshot: ReferenceSnapshot): AnalysisResult {
  let bill = applyConfirmations(sampleDraft(req.sample), req.context);
  for (const e of req.edits) {
    if (!bill.lines.some((l) => l.id === e.line)) throw new RangeError(`unknown line ${e.line}`);
    bill = editLine(bill, e.line, e.field, e.value as never);
  }
  return analyze(bill, snapshot);
}

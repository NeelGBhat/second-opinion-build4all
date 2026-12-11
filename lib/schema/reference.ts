import { z } from 'zod';
import { Cents, IsoDate } from './bill';

/**
 * Reference snapshot: one immutable, manifest-versioned bundle of public references.
 * An analysis never mixes two snapshots.
 */

export const SourceFamily = z.enum(['HOSPITAL_MRF', 'OPPS_ADDB', 'ASP', 'PFS', 'NCCI_PTP_OPH', 'NCCI_MUE_OPH', 'SYNTHETIC_FIXTURE']);
export type SourceFamily = z.infer<typeof SourceFamily>;

export const SourceRef = z.object({
  id: z.string(),
  family: SourceFamily,
  publisher: z.string(),
  title: z.string(),
  page_url: z.url().nullable(),
  download_url: z.string().nullable(),
  retrieved_utc: z.string().nullable(),
  effective_start: IsoDate.nullable(),
  effective_end: IsoDate.nullable(),
  version: z.string().nullable(),
  sha256: z.string().nullable(),
  license_status: z.string(),
  /** True for project-authored fixtures used only in tests/eval. Never shown as a real reference. */
  synthetic: z.boolean().default(false),
});
export type SourceRef = z.infer<typeof SourceRef>;

export const HospitalItem = z.object({
  source_id: z.string(),
  facility_id: z.string(),
  item_key: z.string(),
  cdm: z.string(),
  hcpcs: z.string(),
  description: z.string(),
  setting: z.enum(['outpatient', 'both']),
  modifiers: z.string(),
  drug_unit: z.string().nullable(),
  drug_unit_type: z.string().nullable(),
  gross_cents: Cents.nullable(),
  cash_cents: Cents.nullable(),
  min_cents: Cents.nullable(),
  max_cents: Cents.nullable(),
  inconsistent_fields: z.array(z.string()),
  source_lines: z.array(z.int()),
});
export type HospitalItem = z.infer<typeof HospitalItem>;

export const MueRow = z.object({
  source_id: z.string(),
  hcpcs: z.string(),
  mue_value: z.int().nonnegative(),
  mai: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  rationale: z.string().nullable(),
  effective_start: IsoDate,
  effective_end: IsoDate,
});
export type MueRow = z.infer<typeof MueRow>;

export const PtpRow = z.object({
  source_id: z.string(),
  column1: z.string(),
  column2: z.string(),
  /** 0 = no modifier allowed, 1 = modifier allowed, 9 = not applicable. */
  modifier_indicator: z.union([z.literal(0), z.literal(1), z.literal(9)]),
  effective_start: IsoDate,
  /** Deletion date, null if active. */
  deletion_date: IsoDate.nullable(),
  rationale: z.string().nullable(),
});
export type PtpRow = z.infer<typeof PtpRow>;

export const MedicareRate = z.object({
  source_id: z.string(),
  hcpcs: z.string(),
  basis: z.enum(['OPPS', 'ASP']),
  /** OPPS status indicator if known. */
  status_indicator: z.string().nullable(),
  /** True only when the reference says the code is paid separately (not packaged). Null = unknown. */
  separately_payable: z.boolean().nullable(),
  /** Payment in mills (1/1000 USD) — ASP limits are published to a tenth of a cent. */
  payment_mills: z.int().nonnegative(),
  /** Billing unit the payment applies to, e.g. "15 MG", "per visit". */
  unit: z.string(),
  component: z.enum(['facility', 'drug']),
  effective_start: IsoDate,
  effective_end: IsoDate,
});
export type MedicareRate = z.infer<typeof MedicareRate>;

export const Facility = z.object({
  id: z.string(),
  name: z.string(),
  address: z.string(),
  mrf_last_updated: IsoDate,
  source_id: z.string(),
});
export type Facility = z.infer<typeof Facility>;

export const ReferenceSnapshot = z.object({
  snapshot_id: z.string(),
  manifest_id: z.string(),
  /** "public" = allowlisted export; "local" = gated local import; "test" = synthetic fixtures. */
  scope: z.enum(['public', 'local', 'test']),
  sources: z.array(SourceRef),
  facilities: z.array(Facility),
  hospital_items: z.array(HospitalItem),
  mue: z.array(MueRow),
  ptp: z.array(PtpRow),
  medicare_rates: z.array(MedicareRate),
});
export type ReferenceSnapshot = z.infer<typeof ReferenceSnapshot>;

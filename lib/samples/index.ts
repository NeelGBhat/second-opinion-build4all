/**
 * Bundled synthetic samples. The cached extraction was produced once by the live PDF-text extractor
 * (scripts/samples/cache-extract.ts) and is verified against spec.json; nothing here is hand-typed bill data.
 */
import { Bill, emptyBill, type BillLine, type Totals } from '../schema/bill';
import A from '../../data/samples/A/extraction.json';
import B from '../../data/samples/B/extraction.json';
import C from '../../data/samples/C/extraction.json';

export const SAMPLE_IDS = ['A', 'B', 'C'] as const;
export type SampleId = (typeof SAMPLE_IDS)[number];
export const isSampleId = (x: unknown): x is SampleId => typeof x === 'string' && (SAMPLE_IDS as readonly string[]).includes(x);

type Cached = { id: string; spec_sha256: string; page_count: number; modifiers_visible: boolean; lines: unknown[]; totals: Totals };
const CACHE: Record<SampleId, Cached> = { A: A as Cached, B: B as Cached, C: C as Cached };

export const SAMPLE_META: Record<SampleId, { hospital_name: string; pdf: string; png: string }> = {
  A: { hospital_name: 'Washington Hospital, Fremont CA', pdf: '/samples/A/bill.pdf', png: '/samples/A/preview.png' },
  B: { hospital_name: 'Washington Hospital, Fremont CA', pdf: '/samples/B/bill.pdf', png: '/samples/B/preview.png' },
  C: { hospital_name: 'Washington Hospital, Fremont CA', pdf: '/samples/C/bill.pdf', png: '/samples/C/preview.png' },
};

/** Draft bill straight from the cached extraction: lines and printed totals only; context is unknown until confirmed. */
export function sampleDraft(id: SampleId): Bill {
  const c = CACHE[id];
  return Bill.parse({ ...emptyBill(), hospital_name: SAMPLE_META[id].hospital_name, statement_type: 'itemized', totals: c.totals, lines: c.lines as BillLine[] });
}

/**
 * What each synthetic document itself prints (patient type, payer status, statement period) and what the sample
 * card tells the patient (C is the first page of a longer statement). Shown on Confirm as "read from the document".
 * Self-pay is never pre-confirmed: the patient must tick it.
 */
export const SAMPLE_CONTEXT: Record<SampleId, { reference_facility_id: string; setting: 'outpatient'; component: 'facility'; payer: 'self_pay' | 'insured' | 'unknown'; completeness: 'complete' | 'partial'; service_from: string; service_to: string }> = {
  A: { reference_facility_id: 'wthd-fremont', setting: 'outpatient', component: 'facility', payer: 'self_pay', completeness: 'complete', service_from: '2026-11-14', service_to: '2026-11-14' },
  B: { reference_facility_id: 'wthd-fremont', setting: 'outpatient', component: 'facility', payer: 'insured', completeness: 'complete', service_from: '2026-10-21', service_to: '2026-10-21' },
  C: { reference_facility_id: 'wthd-fremont', setting: 'outpatient', component: 'facility', payer: 'unknown', completeness: 'partial', service_from: '2026-12-01', service_to: '2026-12-02' },
};

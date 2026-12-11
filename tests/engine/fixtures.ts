/**
 * SYNTHETIC test fixtures. Every reference value below is project-authored and fictional; the snapshot is
 * scoped 'test' and its only source is family SYNTHETIC_FIXTURE. Never shown in the product as a real reference.
 */
import type { Bill, BillLine } from '@/lib/schema/bill';
import type { ReferenceSnapshot } from '@/lib/schema/reference';

export const FIX_SOURCE = 'synthetic-fixture-v1';
export const FIX_FACILITY = 'test-facility';

export function testSnapshot(overrides: Partial<ReferenceSnapshot> = {}): ReferenceSnapshot {
  return {
    snapshot_id: 'test-snap-1',
    manifest_id: 'test-manifest-1',
    scope: 'test',
    sources: [{
      id: FIX_SOURCE, family: 'SYNTHETIC_FIXTURE', publisher: 'Second Opinion test suite (synthetic)', title: 'Synthetic rule fixture',
      page_url: null, download_url: null, retrieved_utc: null, effective_start: '2026-10-01', effective_end: '2026-12-31',
      version: 'v1', sha256: null, license_status: 'project-authored synthetic', synthetic: true,
    }],
    facilities: [{ id: FIX_FACILITY, name: 'Synthetic Test Facility', address: 'n/a', mrf_last_updated: '2026-11-23', source_id: FIX_SOURCE }],
    hospital_items: [
      item({ item_key: 'K1', cdm: 'C-100', hcpcs: 'J1885', description: 'KETOROLAC 15 MG INJ', drug_unit: '15.0000', drug_unit_type: 'ME', gross_cents: 10000, cash_cents: 6500, min_cents: 1000, max_cents: 3000, source_lines: [101] }),
      item({ item_key: 'O1', cdm: 'C-200', hcpcs: 'J2405', description: 'ONDANSETRON 4 MG INJ', drug_unit: '4.0000', drug_unit_type: 'ME', gross_cents: 2500, cash_cents: 1600, source_lines: [201] }),
      item({ item_key: 'O2', cdm: 'C-201', hcpcs: 'J2405', description: 'ONDANSETRON 2 MG INJ', drug_unit: '2.0000', drug_unit_type: 'ME', gross_cents: 800, cash_cents: 500, source_lines: [202] }),
      item({ item_key: 'G1', cdm: 'C-300', hcpcs: 'G0378', description: 'OBSERVATION PER HOUR', gross_cents: 30000, cash_cents: 19500, max_cents: null, inconsistent_fields: ['max'], source_lines: [301] }),
      item({ item_key: 'A1', cdm: 'C-400', hcpcs: 'A4216', description: 'STERILE SALINE 10 ML', gross_cents: 2000, cash_cents: 1300, max_cents: 900, source_lines: [401] }),
      item({ item_key: 'L1', cdm: 'C-500', hcpcs: 'J7120', description: 'LACTATED RINGERS 1000 ML', drug_unit: '1000.0000', drug_unit_type: 'ML', gross_cents: 24000, cash_cents: 15600, source_lines: [501] }),
    ],
    mue: [
      mue('J1885', 8, 3), mue('G0378', 72, 3), mue('J2405', 64, 3), mue('J7120', 2, 1), mue('G0480', 1, 2), mue('A4216', 10, 2),
    ],
    ptp: [
      { source_id: FIX_SOURCE, column1: 'J7120', column2: 'J7050', modifier_indicator: 0, effective_start: '2020-01-01', deletion_date: null, rationale: 'synthetic' },
      { source_id: FIX_SOURCE, column1: 'G0480', column2: 'G0479', modifier_indicator: 1, effective_start: '2020-01-01', deletion_date: null, rationale: 'synthetic' },
      { source_id: FIX_SOURCE, column1: 'J1885', column2: 'J2405', modifier_indicator: 0, effective_start: '2020-01-01', deletion_date: '2026-01-01', rationale: 'synthetic deleted' },
      { source_id: FIX_SOURCE, column1: 'G0378', column2: 'J1885', modifier_indicator: 9, effective_start: '2020-01-01', deletion_date: null, rationale: 'synthetic n/a' },
    ],
    medicare_rates: [
      { source_id: FIX_SOURCE, hcpcs: 'J1885', basis: 'ASP', status_indicator: null, separately_payable: null, payment_mills: 569, unit: '15 MG', component: 'drug', effective_start: '2026-10-01', effective_end: '2026-12-31' },
      { source_id: FIX_SOURCE, hcpcs: 'G0378', basis: 'OPPS', status_indicator: 'S', separately_payable: true, payment_mills: 50000, unit: 'per hour', component: 'facility', effective_start: '2026-10-01', effective_end: '2026-12-31' },
      { source_id: FIX_SOURCE, hcpcs: 'J2405', basis: 'OPPS', status_indicator: 'N', separately_payable: false, payment_mills: 0, unit: '1 MG', component: 'drug', effective_start: '2026-10-01', effective_end: '2026-12-31' },
    ],
    ...overrides,
  };
}

function item(p: Partial<ReferenceSnapshot['hospital_items'][number]> & { item_key: string; cdm: string; hcpcs: string; description: string }): ReferenceSnapshot['hospital_items'][number] {
  return {
    source_id: FIX_SOURCE, facility_id: FIX_FACILITY, setting: 'outpatient', modifiers: '', drug_unit: null, drug_unit_type: null,
    gross_cents: null, cash_cents: null, min_cents: null, max_cents: null, inconsistent_fields: [], source_lines: [1], ...p,
  };
}

function mue(hcpcs: string, value: number, mai: 1 | 2 | 3): ReferenceSnapshot['mue'][number] {
  return { source_id: FIX_SOURCE, hcpcs, mue_value: value, mai, rationale: 'synthetic', effective_start: '2026-10-01', effective_end: '2026-12-31' };
}

let n = 0;
export function line(p: Partial<BillLine> = {}): BillLine {
  n++;
  return {
    id: p.id ?? `L${n}`, kind: 'charge', service_date: '2026-11-02', revenue_code: '0636', code: null, charge_code: null,
    modifiers: [], modifiers_visible: true, description: 'SYNTHETIC ITEM', quantity: '1', unit: null,
    unit_price_cents: 1000, amount_cents: 1000, provider_scope: null, encounter: null,
    provenance: { page: 1, row: n, original: {}, source: 'manual', edited: [] }, ...p,
  };
}

export function bill(lines: BillLine[], p: Partial<Bill> = {}): Bill {
  return {
    schema_version: 1, hospital_name: 'Synthetic Test Facility', reference_facility_id: FIX_FACILITY, setting: 'outpatient', component: 'facility',
    payer: 'self_pay', self_pay_confirmed: true, service_from: '2026-11-02', service_to: '2026-11-02', admit_date: null, discharge_date: null,
    statement_type: 'itemized', completeness: 'complete',
    totals: { total_charges_cents: null, adjustments_cents: null, payments_cents: null, balance_due_cents: null },
    lines, ...p,
  };
}

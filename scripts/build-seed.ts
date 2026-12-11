/**
 * Build the public reference snapshot, its manifest and the coverage matrix from normalized local work files.
 *
 * Inputs (local, git-ignored):
 *   data/work/hospital/items.ndjson + summary.json        (pnpm data:ingest:hospital)
 *   data/raw/ncci/normalized/mue-oph-2026q4.ndjson         (scripts/ingest/ncci/extract-mue-oph.mjs)
 *   data/raw/medicare/normalized/asp-2026q4.ndjson         (scripts/ingest/medicare/extract-asp-2026q4.mjs)
 *   docs/sources/medicare-ncci-ledger.json
 * Outputs (committed, deterministic — no wall-clock timestamps):
 *   data/seed/reference-snapshot.json   public allowlisted snapshot (HCPCS Level II only)
 *   data/seed/manifest.json             sources, allowlist, file hashes, counts
 *   data/seed/coverage.json             coverage matrix + gate evaluation
 *   docs/sources/coverage.md            human-readable coverage card
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { classifyCode, isPublicExportable } from '../lib/data/licensing';
import { fromHptDrugUnit, parseDosage, unitsPerItem } from '../lib/data/units';
import { ReferenceSnapshot, type HospitalItem, type MueRow, type MedicareRate, type SourceRef } from '../lib/schema/reference';

const FACILITY_ID = 'wthd-fremont';
const HOSPITAL_SOURCE_ID = 'wthd-mrf-2026-11-23';
const sha = (s: string | Buffer) => createHash('sha256').update(s).digest('hex');
const readNd = <T>(p: string): T[] => readFileSync(p, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l) as T);

type WorkItem = {
  item_key: string; cdm: string; description: string; hcpcs: string; setting: 'outpatient' | 'both'; modifiers: string;
  drug_unit: string | null; drug_unit_type: string | null; gross_cents: number | null; cash_cents: number | null;
  min_cents: number | null; max_cents: number | null; inconsistent_fields: string[]; source_lines: number[];
};
type MueIn = { hcpcs: string; mue_value: number; mai: 1 | 2 | 3; mue_rationale: string | null; effective_start: string; effective_end: string; license_class: string };
type AspIn = { hcpcs: string; dosage: string; payment_limit_raw: string; effective_start: string; effective_end: string; license_class: string; source_row: number; short_descriptor: string };
type LedgerEntry = { id: string; family: string; page_url: string | null; download_url: string | string[] | null; retrieved_utc: string | null; effective_period: { start: string; end: string } | null; version: string | null; sha256: string | null; license_status: string };

function millsFromDollarString(s: string): number {
  const m = /^(\d+)(?:\.(\d{1,3}))?$/.exec(s.trim());
  if (!m) throw new Error(`bad ASP amount ${s}`);
  return Number(m[1]) * 1000 + Number(((m[2] ?? '') + '000').slice(0, 3));
}

function main() {
  const summary = JSON.parse(readFileSync('data/work/hospital/summary.json', 'utf8'));
  const work = readNd<WorkItem>('data/work/hospital/items.ndjson');
  const mueIn = readNd<MueIn>('data/raw/ncci/normalized/mue-oph-2026q4.ndjson');
  const aspIn = readNd<AspIn>('data/raw/medicare/normalized/asp-2026q4.ndjson');
  const ledger = JSON.parse(readFileSync('docs/sources/medicare-ncci-ledger.json', 'utf8')) as LedgerEntry[];
  const led = (id: string) => {
    const e = ledger.find((x) => x.id === id);
    if (!e) throw new Error(`ledger entry missing: ${id}`);
    return e;
  };

  // ---- hospital items: allowlist filter
  const excluded: Record<string, number> = {};
  const bump = (k: string) => (excluded[k] = (excluded[k] ?? 0) + 1);
  const hospital_items: HospitalItem[] = [];
  for (const w of work) {
    const cls = classifyCode(w.hcpcs);
    if (!isPublicExportable(w.hcpcs)) { bump(`hospital_item_excluded_${cls}_license_or_format`); continue; }
    hospital_items.push({
      source_id: HOSPITAL_SOURCE_ID, facility_id: FACILITY_ID, item_key: w.item_key, cdm: w.cdm, hcpcs: w.hcpcs,
      description: w.description, setting: w.setting, modifiers: w.modifiers, drug_unit: w.drug_unit, drug_unit_type: w.drug_unit_type,
      gross_cents: w.gross_cents, cash_cents: w.cash_cents, min_cents: w.min_cents, max_cents: w.max_cents,
      inconsistent_fields: w.inconsistent_fields, source_lines: w.source_lines,
    });
  }
  const publicCodes = new Set(hospital_items.map((i) => i.hcpcs));

  // ---- MUE (Level II rows only; scoped to codes present in the hospital public set to keep the bundle small)
  const mueLed = led('ncci-mue-oph-2026q4');
  const mue: MueRow[] = mueIn
    .filter((r) => { const ok = r.license_class === 'hcpcs_level_ii' && isPublicExportable(r.hcpcs); if (!ok) bump(`mue_excluded_${r.license_class}`); return ok; })
    .filter((r) => publicCodes.has(r.hcpcs))
    .map((r) => ({ source_id: mueLed.id, hcpcs: r.hcpcs, mue_value: r.mue_value, mai: r.mai, rationale: r.mue_rationale, effective_start: r.effective_start, effective_end: r.effective_end }));

  // ---- ASP (Medicare Part B drug payment limits). separately_payable = null: OPPS packaging status unknown (Addendum B gated).
  const aspLed = led('asp-2026q4');
  const medicare_rates: MedicareRate[] = aspIn
    .filter((r) => { const ok = r.license_class === 'hcpcs_level_ii' && isPublicExportable(r.hcpcs); if (!ok) bump(`asp_excluded_${r.license_class}`); return ok; })
    .filter((r) => publicCodes.has(r.hcpcs))
    .map((r) => ({
      source_id: aspLed.id, hcpcs: r.hcpcs, basis: 'ASP' as const, status_indicator: null, separately_payable: null,
      payment_mills: millsFromDollarString(r.payment_limit_raw), unit: r.dosage, component: 'drug' as const,
      effective_start: r.effective_start, effective_end: r.effective_end,
    }));

  const src = (e: LedgerEntry, family: SourceRef['family'], title: string, publisher = 'Centers for Medicare & Medicaid Services'): SourceRef => ({
    id: e.id, family, publisher, title, page_url: e.page_url, download_url: Array.isArray(e.download_url) ? e.download_url[0] : e.download_url,
    retrieved_utc: e.retrieved_utc, effective_start: e.effective_period?.start ?? null, effective_end: e.effective_period?.end ?? null,
    version: e.version, sha256: e.sha256, license_status: 'public-export: HCPCS Level II rows only', synthetic: false,
  });
  const rawMeta = JSON.parse(readFileSync('data/raw/washington/standardcharges.csv.meta.json', 'utf8'));
  const sources: SourceRef[] = [
    {
      id: HOSPITAL_SOURCE_ID, family: 'HOSPITAL_MRF', publisher: 'Washington Township Hospital District (published by the hospital via its vendor)',
      title: 'Washington Hospital standard charges (CMS HPT v3.0.0 machine-readable file)',
      page_url: 'https://apps.para-hcfs.com/HPT/washington-hospital', download_url: rawMeta.final_url, retrieved_utc: rawMeta.retrieved_utc,
      effective_start: summary.meta.last_updated_on, effective_end: null, version: `${summary.meta.version} · last_updated_on ${summary.meta.last_updated_on}`,
      sha256: rawMeta.sha256, license_status: 'hospital-published under 45 CFR 180; public export limited to HCPCS Level II rows', synthetic: false,
    },
    src(aspLed, 'ASP', 'Medicare Part B drug payment limits (ASP pricing file), October 2026'),
    src(mueLed, 'NCCI_MUE_OPH', 'Medicare NCCI MUE — outpatient hospital services, effective 2026-10-01'),
  ];

  const snapshotBody = {
    scope: 'public' as const, sources,
    facilities: [{ id: FACILITY_ID, name: 'Washington Hospital (Washington Township Hospital District)', address: summary.meta.hospital_address, mrf_last_updated: summary.meta.last_updated_on, source_id: HOSPITAL_SOURCE_ID }],
    hospital_items, mue, ptp: [], medicare_rates,
  };
  const contentHash = sha(JSON.stringify(snapshotBody)).slice(0, 12);
  const snapshot = ReferenceSnapshot.parse({ snapshot_id: `public-${contentHash}`, manifest_id: `seed-${contentHash}`, ...snapshotBody });
  mkdirSync('data/seed', { recursive: true });
  const snapJson = JSON.stringify(snapshot) + '\n';
  writeFileSync('data/seed/reference-snapshot.json', snapJson);

  // ---- coverage
  const byCode = new Map<string, HospitalItem[]>();
  for (const i of hospital_items) byCode.set(i.hcpcs, [...(byCode.get(i.hcpcs) ?? []), i]);
  const aspBy = new Map(medicare_rates.map((r) => [r.hcpcs, r]));
  const mueBy = new Map(mue.map((r) => [r.hcpcs, r]));
  const rows = [...byCode.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([code, items]) => {
    const grossVals = new Set(items.map((i) => i.gross_cents));
    const unambiguousGross = items.every((i) => i.gross_cents !== null) && grossVals.size === 1;
    const cashVals = new Set(items.map((i) => i.cash_cents));
    const unambiguousCash = items.every((i) => i.cash_cents !== null) && cashVals.size === 1;
    const maxConsistent = items.length === 1 && items[0].max_cents !== null && !items[0].inconsistent_fields.includes('max');
    const asp = aspBy.get(code);
    const aspUnits = asp ? items.map((i) => unitsPerItem(fromHptDrugUnit(i.drug_unit, i.drug_unit_type), parseDosage(asp.unit))) : [];
    const aspSameUnit = !!asp && aspUnits.length > 0 && aspUnits.every((u) => u === 1);
    const aspConvertible = !!asp && aspUnits.length > 0 && aspUnits.every((u) => u !== null);
    return {
      code, items: items.length, unambiguous_gross: unambiguousGross, unambiguous_cash: unambiguousCash, negotiated_max_consistent: maxConsistent,
      asp: !!asp, asp_same_unit: aspSameUnit, asp_unit_convertible: aspConvertible, mue: mueBy.has(code), mue_mai: mueBy.get(code)?.mai ?? null,
    };
  });
  const count = (f: (r: (typeof rows)[number]) => boolean) => rows.filter(f).length;
  const pricePairs = count((r) => r.unambiguous_gross && r.asp_same_unit);
  const coverage = {
    manifest_id: snapshot.manifest_id,
    gate: {
      definition: '≥40 distinct codes with an unambiguous hospital gross charge AND a compatible Medicare price reference in the same billing unit',
      medicare_price_reference_used: 'ASP payment limit (Part B drug file). OPPS Addendum B not loaded (AMA license acceptance required).',
      distinct_codes_meeting_gate: pricePairs, threshold: 40, passed: pricePairs >= 40,
      caveat: 'ASP packaging status under OPPS is unknown, so R9 abstains; ASP is shown only as labelled context. Passing this data gate does not make R9 fire.',
    },
    per_source: {
      hospital_mrf: { raw_records: summary.counts.records, inpatient_excluded: summary.counts.inpatient, no_hcpcs_excluded: summary.counts.no_hcpcs, outpatient_items_local: work.length, items_exported_public: hospital_items.length, distinct_public_codes: publicCodes.size },
      asp: { rows_in: aspIn.length, level2_rows_for_public_codes: medicare_rates.length },
      mue: { rows_in: mueIn.length, level2_rows_for_public_codes: mue.length },
      ptp: { rows_in: 0, note: 'requires owner acceptance of AMA license; R3 runs only on synthetic test fixtures' },
      opps: { rows_in: 0, note: 'requires owner acceptance of AMA license' },
    },
    codes: {
      public_codes: rows.length,
      unambiguous_gross: count((r) => r.unambiguous_gross), ambiguous_gross: count((r) => !r.unambiguous_gross),
      unambiguous_cash: count((r) => r.unambiguous_cash), negotiated_max_consistent: count((r) => r.negotiated_max_consistent),
      with_asp: count((r) => r.asp), asp_same_unit_and_unambiguous_gross: pricePairs,
      asp_convertible_and_unambiguous_gross: count((r) => r.unambiguous_gross && r.asp_unit_convertible),
      with_mue: count((r) => r.mue), mue_and_unambiguous_gross: count((r) => r.mue && r.unambiguous_gross),
      mai: { 1: count((r) => r.mue_mai === 1), 2: count((r) => r.mue_mai === 2), 3: count((r) => r.mue_mai === 3) },
    },
    exclusions: excluded,
    matrix: rows,
  };
  writeFileSync('data/seed/coverage.json', JSON.stringify(coverage, null, 2) + '\n');

  const manifest = {
    manifest_id: snapshot.manifest_id, snapshot_id: snapshot.snapshot_id, schema: 'ReferenceSnapshot@1',
    builder: 'scripts/build-seed.ts', hospital_parser: summary.parser_version,
    allowlist: { code_classes: ['hcpcs_level2'], families: ['HOSPITAL_MRF', 'ASP', 'NCCI_MUE_OPH'], excluded_classes: ['cpt (AMA)', 'cdt (ADA)', 'other/non-standard'] },
    local_only: ['CPT and CDT rows from every source', 'OPPS Addendum B (not downloaded; license gate)', 'NCCI hospital PTP (not downloaded; license gate)', 'PFS PFREV26D (professional, not used)'],
    sources: sources.map(({ id, family, page_url, download_url, retrieved_utc, effective_start, effective_end, version, sha256, license_status }) => ({ id, family, page_url, download_url, retrieved_utc, effective_start, effective_end, version, sha256, license_status })),
    files: [{ path: 'data/seed/reference-snapshot.json', sha256: sha(snapJson), hospital_items: hospital_items.length, mue: mue.length, medicare_rates: medicare_rates.length, ptp: 0 }],
    raw_inputs_present: existsSync('data/raw/washington/standardcharges.csv'),
  };
  writeFileSync('data/seed/manifest.json', JSON.stringify(manifest, null, 2) + '\n');

  const c = coverage.codes;
  writeFileSync('docs/sources/coverage.md', `# Coverage — ${snapshot.manifest_id}

Generated by \`pnpm data:seed\` (scripts/build-seed.ts). Machine-readable: \`data/seed/coverage.json\`.

## Gate
${coverage.gate.definition}.
Result: **${pricePairs} codes** → ${coverage.gate.passed ? 'PASSED' : 'NOT MET — limited pilot'} (threshold 40).
Medicare price reference: ${coverage.gate.medicare_price_reference_used}
Caveat: ${coverage.gate.caveat}

## Per source
| Source | In | Public export |
|---|---|---|
| Washington Hospital MRF (hospital-published) | ${summary.counts.records} rows → ${work.length} outpatient items with HCPCS | ${hospital_items.length} items, ${publicCodes.size} Level II codes |
| Medicare ASP Oct 2026 | ${aspIn.length} rows | ${medicare_rates.length} rows (codes present at the hospital) |
| NCCI MUE outpatient hospital Q4 2026 | ${mueIn.length} rows | ${mue.length} rows (codes present at the hospital) |
| NCCI hospital PTP | not downloaded (license gate) | 0 |
| OPPS Addendum B | not downloaded (license gate) | 0 |

## Codes (public set)
- Unambiguous hospital gross charge: ${c.unambiguous_gross} of ${c.public_codes} (ambiguous: ${c.ambiguous_gross} — several chargemaster items with different prices)
- Unambiguous discounted cash price: ${c.unambiguous_cash}
- Consistent published negotiated maximum: ${c.negotiated_max_consistent}
- ASP same billing unit + unambiguous gross: ${c.asp_same_unit_and_unambiguous_gross}; convertible units: ${c.asp_convertible_and_unambiguous_gross}
- MUE available: ${c.with_mue} (MAI1 ${c.mai[1]}, MAI2 ${c.mai[2]}, MAI3 ${c.mai[3]}); MUE + unambiguous gross: ${c.mue_and_unambiguous_gross}

## Exclusions
${Object.entries(excluded).map(([k, v]) => `- ${k}: ${v}`).join('\n')}

CPT rows (${work.filter((w) => classifyCode(w.hcpcs) === 'cpt').length} hospital items) stay in local-only work files.
`);
  console.log(JSON.stringify({ manifest_id: snapshot.manifest_id, bytes: snapJson.length, gate: coverage.gate.distinct_codes_meeting_gate, codes: c }, null, 1));
}

main();

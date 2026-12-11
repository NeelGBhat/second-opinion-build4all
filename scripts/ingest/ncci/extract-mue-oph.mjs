#!/usr/bin/env node
// Medicare NCCI MUE, Facility Outpatient Hospital Services, effective 2026-10-01 (quarter ending 2026-12-31).
// Source (downloaded directly, no click-through, see docs/sources/ncci.md):
//   https://www.cms.gov/files/zip/medicare-ncci-2026-q4-facility-outpatient-hospital-services-mue-table.zip
// Usage: node scripts/ingest/ncci/extract-mue-oph.mjs [--zip <path>] [--out <path>]
// Output: one NDJSON row per HCPCS/CPT code. CPT/CDT rows carry license_class so the app can keep them local-only.
import { arg, codeClass, delimitedRecords, listZip, num, sha256File, unzipEntry, writeNdjson } from '../medicare/cms-common.mjs';

const argv = process.argv.slice(2);
const zip = arg(argv, '--zip', 'data/raw/ncci/downloads/medicare-ncci-2026-q4-facility-outpatient-hospital-services-mue-table.zip');
const out = arg(argv, '--out', 'data/raw/ncci/normalized/mue-oph-2026q4.ndjson');
const EXPECTED_SHA256 = 'a45ee8194cf06a2d733850f4b694d1feca08b1b55a0121b8e86574436440b4a6';
const SOURCE = {
  source_id: 'ncci-mue-oph-2026q4',
  effective_start: '2026-10-01',
  effective_end: '2026-12-31',
};

const sha = await sha256File(zip);
if (sha !== EXPECTED_SHA256 && !argv.includes('--allow-new-hash')) {
  console.error(`sha256 ${sha} != pinned ${EXPECTED_SHA256}; pass --allow-new-hash after re-verifying the source`);
  process.exit(1);
}
const csvName = (await listZip(zip)).find((n) => /\.csv$/i.test(n));
if (!csvName) throw new Error('no CSV member in archive');

async function* rows() {
  let header = null;
  for await (const rec of delimitedRecords(unzipEntry(zip, csvName))) {
    if (!header) {
      // Record 1 is the AMA copyright notice; the header record starts with "HCPCS/\nCPT Code".
      if (/^HCPCS/i.test(rec[0]?.trim() ?? '')) {
        header = rec.map((h) => h.replace(/\s+/g, ' ').trim());
        const want = ['HCPCS/ CPT Code', 'Outpatient Hospital Services MUE Values', 'MUE Adjudication Indicator', 'MUE Rationale'];
        if (want.some((w, i) => header[i] !== w)) throw new Error(`unexpected header: ${JSON.stringify(header)}`);
      }
      continue;
    }
    const code = rec[0]?.trim();
    if (!code) continue;
    const maiRaw = rec[2]?.trim() ?? '';
    const mai = /^([123])\b/.exec(maiRaw)?.[1];
    yield {
      ...SOURCE,
      hcpcs: code,
      license_class: codeClass(code),
      mue_value: num(rec[1]),
      mai: mai ? Number(mai) : null,
      mai_label: maiRaw.replace(/^[123]\s*/, '') || null,
      mue_rationale: rec[3]?.trim() || null,
    };
  }
  if (!header) throw new Error('header row not found');
}

const n = await writeNdjson(out, rows());
console.log(JSON.stringify({ out, rows: n, zip_sha256: sha, member: csvName }));

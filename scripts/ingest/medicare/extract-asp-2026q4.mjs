#!/usr/bin/env node
// Medicare Part B ASP drug payment limits, effective 2026-10-01 through 2026-12-31 (final file posted 09/17/2026).
// Source (downloaded directly, no click-through):
//   https://www.cms.gov/files/zip/october-2026-medicare-part-b-payment-limit-files-final.zip
// Reads the "section 508 version ... Payment Limit File 091626.csv" member. Records 1-8 are title and notes;
// the header record begins "HCPCS Code,Short Description,HCPCS Code Dosage,Payment Limit,...".
// Payment limits are published in dollars to 3 decimals, so payment_limit_cents can carry one decimal place
// (e.g. "0.084" -> 8.4). It is computed from the string, without float rounding.
// Usage: node scripts/ingest/medicare/extract-asp-2026q4.mjs [--zip <path>] [--out <path>]
import { arg, codeClass, delimitedRecords, listZip, sha256File, unzipEntry, writeNdjson } from './cms-common.mjs';

const argv = process.argv.slice(2);
const zip = arg(argv, '--zip', 'data/raw/medicare/downloads/october-2026-medicare-part-b-payment-limit-files-final.zip');
const out = arg(argv, '--out', 'data/raw/medicare/normalized/asp-2026q4.ndjson');
const EXPECTED_SHA256 = 'a9b7afa80aae96c43cf84bf0b18648f1974429de2913e2e29d8342747174c417';
const HEADER = ['HCPCS Code', 'Short Description', 'HCPCS Code Dosage', 'Payment Limit', 'Co-insurance Percentage',
  'Vaccine AWP%', 'Vaccine Limit', 'Blood AWP%', 'Blood limit', 'Clotting Factor', 'Notes'];

const sha = await sha256File(zip);
if (sha !== EXPECTED_SHA256 && !argv.includes('--allow-new-hash')) {
  console.error(`sha256 ${sha} != pinned ${EXPECTED_SHA256}; pass --allow-new-hash after re-verifying the source`);
  process.exit(1);
}
const member = (await listZip(zip)).find((n) => /payment limit file.*\.csv$/i.test(n));
if (!member) throw new Error('payment limit CSV member not found');

/** "2.263" -> 226.3 cents, exactly (via integer thousandths of a dollar). */
function dollarsToCents(s) {
  const m = /^(\d+)(?:\.(\d{1,3}))?$/.exec(String(s).trim().replace(/[$,]/g, ''));
  if (!m) return null;
  const milli = Number(m[1]) * 1000 + Number((m[2] ?? '').padEnd(3, '0'));
  return milli / 10;
}

async function* rows() {
  let header = false, recNo = 0;
  for await (const rec of delimitedRecords(unzipEntry(zip, member))) {
    recNo++;
    const c = rec.map((x) => x.trim());
    if (!header) {
      if (c[0] === 'HCPCS Code') {
        if (HEADER.some((h, i) => c[i] !== h)) throw new Error(`unexpected header: ${JSON.stringify(c)}`);
        header = true;
      }
      continue;
    }
    if (!/^[0-9A-Z]{5}$/.test(c[0] ?? '')) continue;
    yield {
      source_id: 'asp-2026q4', effective_start: '2026-10-01', effective_end: '2026-12-31',
      hcpcs: c[0],
      short_descriptor: c[1] || null,
      dosage: c[2] || null,
      payment_limit_cents: dollarsToCents(c[3]),
      payment_limit_raw: c[3] || null,
      coinsurance_pct: c[4] === '' ? null : Number(c[4]),
      notes: c[10] || null,
      license_class: codeClass(c[0]),
      source_row: recNo,
    };
  }
  if (!header) throw new Error('header row not found');
}

const n = await writeNdjson(out, rows());
console.log(JSON.stringify({ out, rows: n, zip_sha256: sha, member }));

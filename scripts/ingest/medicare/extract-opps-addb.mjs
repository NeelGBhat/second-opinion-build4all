#!/usr/bin/env node
// OPPS Addendum B, October 2026 (effective 2026-10-01..2026-12-31).
// GATED: the only CMS link is the AMA CPT click-through https://www.cms.gov/apps/ama/license.asp?file=/files/zip/October-2026-OPPS-Addendum-B.zip
// This script never downloads. The project owner must accept the license in a browser and place the ZIP locally.
// Column layout is NOT yet verified against the October 2026 file; columns are matched by header text and the script
// fails loudly (printing the header it saw) if a required column is missing.
// Usage: node scripts/ingest/medicare/extract-opps-addb.mjs --zip <owner-downloaded.zip> [--out <path>]
import { arg, codeClass, delimitedRecords, listZip, num, sha256File, unzipEntry, writeNdjson } from './cms-common.mjs';

const argv = process.argv.slice(2);
const zip = arg(argv, '--zip');
const out = arg(argv, '--out', 'data/raw/medicare/normalized/opps-addb-2026-10.ndjson');
if (!zip) { console.error('--zip <path to owner-accepted October-2026-OPPS-Addendum-B.zip> is required'); process.exit(2); }

const COLS = {
  hcpcs: [/^HCPCS( Code)?$/i, true],
  short_descriptor: [/short desc/i, false],
  status_indicator: [/^SI$|status ind/i, true],
  apc: [/^APC$/i, true],
  relative_weight: [/relative weight/i, false],
  payment_rate: [/payment rate/i, true],
  national_unadjusted_copayment: [/national unadjusted copay/i, false],
  minimum_unadjusted_copayment: [/minimum unadjusted copay/i, false],
};

const members = await listZip(zip);
const csv = members.find((n) => /\.csv$/i.test(n));
if (!csv) { console.error(`no CSV member; members: ${members.join(', ')}`); process.exit(1); }
const sha = await sha256File(zip);

async function* rows() {
  let idx = null;
  for await (const rec of delimitedRecords(unzipEntry(zip, csv))) {
    const cells = rec.map((c) => c.replace(/\s+/g, ' ').trim());
    if (!idx) {
      if (!cells.some((c) => COLS.hcpcs[0].test(c))) continue;
      idx = {};
      for (const [k, [re, required]] of Object.entries(COLS)) {
        const i = cells.findIndex((c) => re.test(c));
        if (i < 0 && required) throw new Error(`required column ${k} not found in header: ${JSON.stringify(cells)}`);
        idx[k] = i;
      }
      console.error(`header: ${JSON.stringify(cells)}`);
      continue;
    }
    const code = cells[idx.hcpcs];
    if (!/^[0-9A-Z]{5}$/.test(code ?? '')) continue;
    const cls = codeClass(code);
    const r = { source_id: 'opps-addb-2026-10', effective_start: '2026-10-01', effective_end: '2026-12-31', hcpcs: code, license_class: cls };
    for (const k of Object.keys(COLS)) {
      if (k === 'hcpcs' || idx[k] < 0) continue;
      const v = cells[idx[k]];
      r[k] = ['relative_weight', 'payment_rate', 'national_unadjusted_copayment', 'minimum_unadjusted_copayment'].includes(k) ? num(v) : (v || null);
    }
    yield r;
  }
  if (!idx) throw new Error('header row not found');
}

const n = await writeNdjson(out, rows());
console.log(JSON.stringify({ out, rows: n, zip_sha256: sha, member: csv }));

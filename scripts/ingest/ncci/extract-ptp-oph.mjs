#!/usr/bin/env node
// Medicare NCCI Hospital (outpatient, "ccioph") PTP edits v323r0, effective 2026-10-01 (files f1..f4).
// GATED: every hospital PTP link on
//   https://www.cms.gov/medicare/coding-billing/national-correct-coding-initiative-ncci-edits/medicare-ncci-procedure-procedure-ptp-edits
// goes through the AMA CPT click-through (/license/ama?file=...). This script never downloads; the project owner must
// accept the license in a browser and place the four ZIPs locally.
// Layout is NOT yet verified against v323r0: data rows are recognised by shape (two 5-char codes, then fields) and the
// script prints the first non-data records it skipped so the header can be checked by a human.
// Usage: node scripts/ingest/ncci/extract-ptp-oph.mjs --zip f1.zip --zip f2.zip --zip f3.zip --zip f4.zip [--out <path>]
import { codeClass, delimitedRecords, listZip, sha256File, unzipEntry, writeNdjson } from '../medicare/cms-common.mjs';

const argv = process.argv.slice(2);
const zips = argv.flatMap((a, i) => (a === '--zip' ? [argv[i + 1]] : []));
const outI = argv.indexOf('--out');
const out = outI >= 0 ? argv[outI + 1] : 'data/raw/ncci/normalized/ptp-oph-v323r0.ndjson';
if (!zips.length) { console.error('at least one --zip <owner-accepted ccioph ZIP> is required'); process.exit(2); }

const CODE = /^[0-9A-Z]{5}$/;
// A pair is only as exportable as its most restricted code.
const pairClass = (a, b) => ['cpt_ama', 'cdt_ada', 'unknown'].find((k) => a === k || b === k) ?? 'hcpcs_level_ii';
const yyyymmdd =(s) => (/^\d{8}$/.test(s) ? `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}` : null);

async function* rows() {
  for (const zip of zips) {
    const sha = await sha256File(zip);
    const member = (await listZip(zip)).find((n) => /\.txt$/i.test(n));
    if (!member) throw new Error(`no .txt member in ${zip}`);
    console.error(`${zip} sha256=${sha} member=${member}`);
    let skipped = 0;
    for await (const rec of delimitedRecords(unzipEntry(zip, member), '\t')) {
      const c = rec.map((x) => x.trim());
      if (!(CODE.test(c[0] ?? '') && CODE.test(c[1] ?? '') && c.length >= 6)) {
        if (skipped++ < 8 && c.join('')) console.error(`  skipped: ${JSON.stringify(c)}`);
        continue;
      }
      const [col1, col2, prior1996, eff, del, mod, rationale] = c;
      yield {
        source_id: 'ncci-ptp-oph-v323r0', column1: col1, column2: col2,
        license_class: pairClass(codeClass(col1), codeClass(col2)),
        in_existence_prior_1996: prior1996 === '*',
        effective_date: yyyymmdd(eff), deletion_date: yyyymmdd(del),
        modifier_indicator: /^[019]$/.test(mod) ? Number(mod) : null,
        ptp_edit_rationale: rationale || null,
      };
    }
  }
}

const n = await writeNdjson(out, rows());
console.log(JSON.stringify({ out, rows: n }));

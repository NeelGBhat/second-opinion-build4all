#!/usr/bin/env node
// Medicare PFS National Payment Amount File, revision PFREV26D (October 2026 release, posted 2026-08-25).
// Record-only reference: professional (PFS) amounts. NEVER substitute these for OPPS facility payments.
// Source (downloaded directly, no click-through): https://www.cms.gov/files/zip/pfrev26d-posted-08-25-2026.zip
// The outer ZIP nests PFREV26D/PF26PD_nonQP.zip and PFREV26D/PF26PD_QP.zip, each holding PFREV26D.txt.
// Record layout taken from PF26PD.pdf inside the archive (16 quoted, comma-separated fields; "TRL-" trailer rows).
// Usage: node scripts/ingest/medicare/extract-pfrev26d.mjs [--zip <path>] [--out <path>]
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { arg, codeClass, delimitedRecords, num, sha256File, unzipEntry, writeNdjson } from './cms-common.mjs';

const argv = process.argv.slice(2);
const zip = arg(argv, '--zip', 'data/raw/medicare/downloads/pfrev26d-posted-08-25-2026.zip');
const out = arg(argv, '--out', 'data/raw/medicare/normalized/pfs-pfrev26d.ndjson');
const EXPECTED_SHA256 = '4a6130bcceb35932cb5fb22966108c5b844fa5e87de8b1c5a9e7b3cb5cdfb85f';
const FIELDS = ['year', 'carrier', 'locality', 'hcpcs', 'modifier', 'nonfacility_fee', 'facility_fee', 'filler',
  'pctc_indicator', 'status_code', 'mult_surgery_indicator', 'therapy50_noninstitutional', 'therapy50_institutional',
  'opps_indicator', 'opps_nonfacility_fee', 'opps_facility_fee'];
const MONEY = new Set(['nonfacility_fee', 'facility_fee', 'therapy50_noninstitutional', 'therapy50_institutional',
  'opps_nonfacility_fee', 'opps_facility_fee']);

const sha = await sha256File(zip);
if (sha !== EXPECTED_SHA256 && !argv.includes('--allow-new-hash')) {
  console.error(`sha256 ${sha} != pinned ${EXPECTED_SHA256}; pass --allow-new-hash after re-verifying the source`);
  process.exit(1);
}

const work = mkdtempSync(join(tmpdir(), 'pfrev26d-'));
async function* rows() {
  for (const variant of ['nonQP', 'QP']) {
    const inner = join(work, `PF26PD_${variant}.zip`);
    const chunks = [];
    for await (const c of unzipEntry(zip, `PFREV26D/PF26PD_${variant}.zip`)) chunks.push(c);
    writeFileSync(inner, Buffer.concat(chunks));
    for await (const rec of delimitedRecords(unzipEntry(inner, 'PFREV26D.txt'))) {
      if (rec.length === 1 && /^TRL-/.test(rec[0])) continue; // copyright trailer
      if (rec.length !== FIELDS.length) throw new Error(`unexpected field count ${rec.length}: ${rec.join('|')}`);
      const r = { source_id: 'pfs-pfrev26d', release: 'PFREV26D', qp_status: variant };
      FIELDS.forEach((f, i) => { if (f !== 'filler') r[f] = MONEY.has(f) ? num(rec[i]) : rec[i].trim(); });
      r.license_class = codeClass(r.hcpcs);
      r.setting_note = 'PFS professional amount; not an OPPS facility payment';
      yield r;
    }
  }
}

try {
  const n = await writeNdjson(out, rows());
  console.log(JSON.stringify({ out, rows: n, zip_sha256: sha }));
} finally {
  rmSync(work, { recursive: true, force: true });
}

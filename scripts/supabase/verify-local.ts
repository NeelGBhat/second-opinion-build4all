/**
 * db:verify-local — proves the migrations + seed on a throwaway local Postgres 17 (Docker), with Supabase's client roles:
 * anon/authenticated can SELECT every reference table, cannot INSERT/UPDATE/DELETE; CPT-shaped codes are rejected even
 * for the owner; and a snapshot rebuilt from rows read AS anon gives byte-identical findings and receipts to the bundled
 * seed for samples A, B and C. Does not touch any hosted project. Usage: pnpm db:verify-local
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { analyze } from '../../lib/engine';
import { ReferenceSnapshot } from '../../lib/schema/reference';
import { SAMPLE_IDS, sampleDraft } from '../../lib/samples';
import { applyConfirmations } from '../../lib/confirm/apply';

const NAME = `so-pg-verify-${process.pid}`;
const results: [string, boolean, string][] = [];
const check = (n: string, ok: boolean, d = '') => results.push([n, ok, d]);
const docker = (...a: string[]) => execFileSync('docker', a, { encoding: 'utf8' });
const psql = (sql: string, role = 'postgres') => spawnSync('docker', ['exec', '-i', NAME, 'psql', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-qAt'],
  { input: (role === 'postgres' ? '' : `set role ${role};\n`) + sql, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

docker('run', '-d', '--rm', '--name', NAME, '-e', 'POSTGRES_PASSWORD=local-only-verify', 'postgres:17-alpine');
try {
  for (let i = 0; i < 60 && spawnSync('docker', ['exec', NAME, 'pg_isready', '-U', 'postgres']).status !== 0; i++) execFileSync('sleep', ['1']);
  execFileSync('sleep', ['2']);
  // Supabase's client roles (on a hosted project these already exist).
  const roles = psql(`create role anon nologin; create role authenticated nologin; grant usage on schema public to anon, authenticated;`);
  check('roles created', roles.status === 0, roles.stderr);
  for (const f of readdirSync('supabase/migrations').sort()) {
    const r = psql(readFileSync(`supabase/migrations/${f}`, 'utf8'));
    check(`migration ${f}`, r.status === 0, r.stderr.trim());
  }
  const seed = psql(readFileSync('supabase/seed.sql', 'utf8'));
  check('seed.sql loads', seed.status === 0, seed.stderr.trim().slice(0, 300));

  const snap = ReferenceSnapshot.parse(JSON.parse(readFileSync('data/seed/reference-snapshot.json', 'utf8')));
  const counts: Record<string, number> = { hospital_charges: snap.hospital_items.length, medicare_rates: snap.medicare_rates.length, ncci_mue: snap.mue.length, ncci_ptp: snap.ptp.length, hospitals: snap.facilities.length, reference_sources: snap.sources.length };
  for (const [t, n] of Object.entries(counts)) {
    for (const role of ['anon', 'authenticated']) {
      const r = psql(`select count(*) from public.${t};`, role);
      check(`${role} can read ${t} (${n} rows)`, r.status === 0 && Number(r.stdout.trim()) === n, r.stderr.trim() || r.stdout.trim());
    }
  }
  const denied = (sql: string, role: string) => { const r = psql(sql, role); return r.status !== 0 && /permission denied|row-level security/.test(r.stderr); };
  for (const role of ['anon', 'authenticated']) {
    check(`${role} INSERT denied`, denied(`insert into public.ncci_mue (manifest_id, source_id, hcpcs, mue_value, mai, effective_start, effective_end) select manifest_id, source_id, 'J9999', 1, 1, '2026-10-01', '2026-12-31' from public.ncci_mue limit 1;`, role));
    check(`${role} UPDATE denied`, denied(`update public.hospital_charges set cash_cents = 0;`, role));
    check(`${role} DELETE denied`, denied(`delete from public.medicare_rates;`, role));
    check(`${role} cannot create tables`, denied(`create table public.patient_notes (x text);`, role));
  }
  const cpt = psql(`insert into public.ncci_mue (manifest_id, source_id, hcpcs, mue_value, mai, effective_start, effective_end) select manifest_id, source_id, '99284', 1, 1, '2026-10-01', '2026-12-31' from public.ncci_mue limit 1;`);
  check('CPT-shaped code rejected even for the owner', cpt.status !== 0 && /hcpcs_l2/.test(cpt.stderr), cpt.stderr.trim());
  const noPatient = psql(`select count(*) from information_schema.tables where table_schema = 'public' and table_name ~ '(patient|bill|analysis|session|upload|event)';`);
  check('no patient/analysis/session tables exist', noPatient.stdout.trim() === '0');

  // Parity: rebuild the snapshot from rows read as anon, run the engine, compare with the bundled seed.
  const q = (sql: string) => { const r = psql(`select coalesce(json_agg(t), '[]') from (${sql}) t;`, 'anon'); if (r.status) throw new Error(r.stderr); return JSON.parse(r.stdout); };
  const fromDb = ReferenceSnapshot.parse({
    snapshot_id: q('select snapshot_id from public.reference_manifests')[0].snapshot_id,
    manifest_id: q('select manifest_id from public.reference_manifests')[0].manifest_id,
    scope: 'public',
    sources: q(`select source_id as id, family, publisher, title, page_url, download_url, to_char(retrieved_utc at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') as retrieved_utc,
      effective_start::text, effective_end::text, version, sha256, license_status, false as synthetic from public.reference_sources order by source_id`),
    facilities: q('select facility_id as id, name, address, mrf_last_updated::text, source_id from public.hospitals order by facility_id'),
    hospital_items: q('select source_id, facility_id, item_key, cdm, hcpcs, description, setting, modifiers, drug_unit, drug_unit_type, gross_cents, cash_cents, min_cents, max_cents, inconsistent_fields, source_lines from public.hospital_charges order by id'),
    mue: q('select source_id, hcpcs, mue_value, mai, rationale, effective_start::text, effective_end::text from public.ncci_mue order by hcpcs'),
    ptp: q('select source_id, column1, column2, modifier_indicator, effective_start::text, deletion_date::text, rationale from public.ncci_ptp'),
    medicare_rates: q('select source_id, hcpcs, basis, status_indicator, separately_payable, payment_mills, unit, component, effective_start::text, effective_end::text from public.medicare_rates order by hcpcs, basis, component'),
  });
  check('manifest id matches bundled seed', fromDb.manifest_id === snap.manifest_id, `${fromDb.manifest_id} vs ${snap.manifest_id}`);
  for (const id of SAMPLE_IDS) {
    const exp = JSON.parse(readFileSync(`data/samples/${id}/expected.json`, 'utf8'));
    const bill = applyConfirmations(sampleDraft(id), exp.confirm);
    const a = JSON.stringify(analyze(bill, snap)), b = JSON.stringify(analyze(bill, fromDb));
    check(`sample ${id}: DB rows give identical findings + receipts`, a === b, a === b ? '' : 'differs');
  }
} finally {
  spawnSync('docker', ['rm', '-f', NAME]);
}
const w = Math.max(...results.map((r) => r[0].length));
for (const [n, ok, d] of results) console.log(`${ok ? 'PASS' : 'FAIL'}  ${n.padEnd(w)}  ${ok ? '' : d}`);
const failed = results.filter((r) => !r[1]).length;
console.log(`\ndb:verify-local ${failed ? 'FAILED' : 'passed'}: ${results.length - failed}/${results.length} (postgres:17-alpine, Supabase roles emulated)`);
process.exit(failed ? 1 : 0);

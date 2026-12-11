/**
 * pnpm data:verify — audit the committed public seed.
 *  1. Schema: snapshot parses as ReferenceSnapshot.
 *  2. Licensing: no CPT/CDT/other code anywhere in the public snapshot; every source is allowlisted.
 *  3. Manifest: file hash matches; counts match.
 *  4. No join inflation: item_key unique; one MUE row per code; one ASP row per code.
 *  5. Source-row round trip (only when the raw MRF is present locally): for a deterministic sample of
 *     exported items, re-read the cited physical line in the raw CSV and confirm code, setting and money values.
 *  6. Reproducibility: re-running the builder yields byte-identical output (only when raw inputs are present).
 * Exit code 0 only if every executed check passes. Skipped checks are printed as SKIPPED with the reason.
 */
import { readFileSync, existsSync, createReadStream, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createInterface } from 'node:readline';
import { parse } from 'csv-parse/sync';
import { ReferenceSnapshot } from '../lib/schema/reference';
import { classifyCode } from '../lib/data/licensing';
import { parseMoneyToCents } from '../lib/schema/money';

type Result = { check: string; status: 'PASS' | 'FAIL' | 'SKIPPED'; detail: string };
const results: Result[] = [];
const rec = (check: string, ok: boolean | null, detail: string) => results.push({ check, status: ok === null ? 'SKIPPED' : ok ? 'PASS' : 'FAIL', detail });
const sha = (b: string | Buffer) => createHash('sha256').update(b).digest('hex');

async function readLines(path: string, wanted: Set<number>): Promise<Map<number, string>> {
  const out = new Map<number, string>();
  const max = Math.max(...wanted);
  let n = 0;
  const rl = createInterface({ input: createReadStream(path), crlfDelay: Infinity });
  for await (const line of rl) {
    n++;
    if (wanted.has(n)) out.set(n, line);
    if (n >= max) break;
  }
  rl.close();
  return out;
}

async function main() {
  const snapText = readFileSync('data/seed/reference-snapshot.json', 'utf8');
  const manifest = JSON.parse(readFileSync('data/seed/manifest.json', 'utf8'));
  const parsed = ReferenceSnapshot.safeParse(JSON.parse(snapText));
  rec('schema', parsed.success, parsed.success ? 'ReferenceSnapshot parses' : parsed.error.message.slice(0, 300));
  if (!parsed.success) return finish();
  const s = parsed.data;

  const codes = [...s.hospital_items.map((i) => i.hcpcs), ...s.mue.map((m) => m.hcpcs), ...s.medicare_rates.map((r) => r.hcpcs), ...s.ptp.flatMap((p) => [p.column1, p.column2])];
  const bad = codes.filter((c) => classifyCode(c) !== 'hcpcs_level2');
  rec('licensing: only HCPCS Level II codes', bad.length === 0, bad.length ? `restricted codes present: ${[...new Set(bad)].slice(0, 10).join(', ')}` : `${codes.length} code references, all Level II`);
  const allowFamilies = new Set(manifest.allowlist.families);
  const badFam = s.sources.filter((x) => !allowFamilies.has(x.family) || x.synthetic);
  rec('licensing: sources allowlisted, none synthetic', badFam.length === 0, badFam.map((x) => x.id).join(', ') || `${s.sources.length} sources`);

  const f = manifest.files[0];
  rec('manifest hash', f.sha256 === sha(snapText), `manifest ${f.sha256.slice(0, 12)} vs file ${sha(snapText).slice(0, 12)}`);
  rec('manifest ids', manifest.manifest_id === s.manifest_id && manifest.snapshot_id === s.snapshot_id, s.manifest_id);
  rec('manifest counts', f.hospital_items === s.hospital_items.length && f.mue === s.mue.length && f.medicare_rates === s.medicare_rates.length, `${s.hospital_items.length}/${s.mue.length}/${s.medicare_rates.length}`);

  const keys = new Set(s.hospital_items.map((i) => i.item_key));
  rec('no duplicate hospital item keys', keys.size === s.hospital_items.length, `${keys.size} unique of ${s.hospital_items.length}`);
  rec('one MUE row per code', new Set(s.mue.map((m) => m.hcpcs)).size === s.mue.length, `${s.mue.length}`);
  rec('one ASP row per code', new Set(s.medicare_rates.map((m) => m.hcpcs + m.basis)).size === s.medicare_rates.length, `${s.medicare_rates.length}`);
  const missingVals = s.hospital_items.filter((i) => i.gross_cents === null && !i.inconsistent_fields.includes('gross')).length;
  rec('null gross only when inconsistent across payer rows', missingVals === 0, `${missingVals} unexplained nulls`);

  const RAW = 'data/raw/washington/standardcharges.csv';
  if (!existsSync(RAW)) {
    rec('source-row round trip', null, 'raw MRF not present (run pnpm data:fetch)');
    rec('reproducible rebuild', null, 'raw inputs not present');
    return finish();
  }
  // deterministic sample: every k-th item
  const k = Math.max(1, Math.floor(s.hospital_items.length / 40));
  const sample = s.hospital_items.filter((_, i) => i % k === 0).slice(0, 40);
  const lines = await readLines(RAW, new Set(sample.map((i) => i.source_lines[0])));
  const header = parse(readFileSync(RAW, 'utf8').slice(0, 20000).split(/\r?\n/)[2])[0] as string[];
  let ok = 0;
  const fails: string[] = [];
  for (const item of sample) {
    const line = lines.get(item.source_lines[0]);
    if (!line) { fails.push(`${item.item_key}: line missing`); continue; }
    const row = parse(line, { relax_quotes: true })[0] as string[];
    const r: Record<string, string> = Object.fromEntries(header.map((h, i) => [h, row[i] ?? '']));
    const codeOk = [1, 2, 3, 4].some((n) => r[`code|${n}`]?.toUpperCase() === item.hcpcs && r[`code|${n}|type`] === 'HCPCS');
    const cdmOk = [1, 2, 3, 4].some((n) => r[`code|${n}`] === item.cdm && r[`code|${n}|type`] === 'CDM');
    const grossOk = item.gross_cents === null || parseMoneyToCents(r['standard_charge|gross']) === item.gross_cents;
    const cashOk = item.cash_cents === null || parseMoneyToCents(r['standard_charge|discounted_cash']) === item.cash_cents;
    const settingOk = r.setting === item.setting;
    if (codeOk && cdmOk && grossOk && cashOk && settingOk) ok++;
    else fails.push(`${item.item_key} line ${item.source_lines[0]} code:${codeOk} cdm:${cdmOk} gross:${grossOk} cash:${cashOk} setting:${settingOk}`);
  }
  rec('source-row round trip', fails.length === 0, `${ok}/${sample.length} sampled items match their cited raw line${fails.length ? '; ' + fails.slice(0, 3).join(' | ') : ''}`);

  const before = sha(readFileSync('data/seed/reference-snapshot.json'));
  execFileSync(process.execPath, ['--import', 'tsx', 'scripts/build-seed.ts'], { stdio: 'ignore' });
  const after = sha(readFileSync('data/seed/reference-snapshot.json'));
  rec('reproducible rebuild', before === after, `${before.slice(0, 12)} → ${after.slice(0, 12)}`);
  finish();
}

function finish() {
  const failed = results.filter((r) => r.status === 'FAIL');
  for (const r of results) console.log(`${r.status.padEnd(7)} ${r.check} — ${r.detail}`);
  mkdirSync('reports/data', { recursive: true });
  writeFileSync('reports/data/verify-latest.json', JSON.stringify({ results }, null, 2) + '\n');
  console.log(failed.length ? `\n${failed.length} check(s) FAILED` : `\nAll executed checks passed (${results.filter((r) => r.status === 'SKIPPED').length} skipped).`);
  process.exit(failed.length ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });

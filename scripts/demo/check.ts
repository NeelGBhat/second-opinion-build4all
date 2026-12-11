/**
 * demo:check — fails (exit 1) if the filming setup is not trustworthy:
 * missing film fixtures, missing/unpermitted reference data, sample results that drift from their declared truth,
 * eval numbers that disagree with the committed report or with numbers quoted in the film kit, or a sample path
 * that needs a key. Optional `--url=https://…` also probes a deployment (public pages, sample files, CSP).
 * Usage: pnpm demo:check [--url=https://second-opinion-build4all.vercel.app]
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { analyze } from '../../lib/engine';
import { ReferenceSnapshot } from '../../lib/schema/reference';
import { SAMPLE_IDS, sampleDraft } from '../../lib/samples';
import { applyConfirmations, editLine } from '../../lib/confirm/apply';
import { classifyCode } from '../../lib/data/licensing';

const results: { name: string; ok: boolean; detail: string }[] = [];
const check = (name: string, ok: boolean, detail = '') => results.push({ name, ok, detail });
const sha = (p: string) => createHash('sha256').update(readFileSync(p)).digest('hex');
const json = (p: string) => JSON.parse(readFileSync(p, 'utf8'));

// 1 · Film fixtures: served sample files equal the rendered originals; film kit present.
for (const id of SAMPLE_IDS) for (const f of ['bill.pdf', 'bill-scan.pdf', 'preview.png']) {
  const pub = `public/samples/${id}/${f}`, src = `data/samples/${id}/${f}`;
  check(`fixture ${pub}`, existsSync(pub) && existsSync(src) && sha(pub) === sha(src), existsSync(pub) ? 'differs from data/samples (run pnpm demo:reset)' : 'missing');
}
const KIT = ['RUN-OF-SHOW.md', 'NARRATION.md', 'CAPTIONS.srt', 'DEVPOST.md', 'CREDITS.md', 'HANDOFF.md', 'FILMING-CARD.md'];
for (const f of KIT) check(`film kit docs/demo/${f}`, existsSync(`docs/demo/${f}`) && statSync(`docs/demo/${f}`).size > 200, 'missing or empty');
const shots = existsSync('docs/demo/screenshots') ? readdirSync('docs/demo/screenshots').filter((f) => f.endsWith('.png')) : [];
check('film kit screenshots (≥ 6 png)', shots.length >= 6, `${shots.length} found`);
for (const f of ['docs/demo/letter-example-en.pdf', 'docs/demo/architecture.svg', 'docs/demo/eval-excerpt.md']) check(`film kit ${f}`, existsSync(f), 'missing');

// 2 · Reference data present and within the public licensing allowlist.
const manifest = json('data/seed/manifest.json');
const snap = ReferenceSnapshot.parse(json('data/seed/reference-snapshot.json'));
check('seed: hospital items loaded', snap.hospital_items.length > 0, `${snap.hospital_items.length}`);
check('seed: Medicare drug rates loaded', snap.medicare_rates.length > 0, `${snap.medicare_rates.length}`);
check('seed: MUE rows loaded', snap.mue.length > 0, `${snap.mue.length}`);
check('seed: every manifest family has a source', (manifest.allowlist.families as string[]).every((fam) => (manifest.sources as { family: string }[]).some((s) => s.family === fam)));
const allowed = new Set<string>(manifest.allowlist.code_classes);
const seedCodes = [...snap.hospital_items.map((i) => i.hcpcs), ...snap.medicare_rates.map((r) => r.hcpcs), ...snap.mue.map((m) => m.hcpcs)];
const badSeed = [...new Set(seedCodes.filter((c) => !allowed.has(classifyCode(c))))];
check('licensing: seed codes within allowlist', badSeed.length === 0, badSeed.slice(0, 5).join(', '));
const badSample = SAMPLE_IDS.flatMap((id) => sampleDraft(id).lines.map((l) => l.code).filter((c): c is string => !!c && !allowed.has(classifyCode(c))));
check('licensing: bundled sample codes within allowlist', badSample.length === 0, badSample.join(', '));

// 3 · Samples reproduce their hand-declared outcomes, with no environment (keys) at all.
for (const id of SAMPLE_IDS) {
  const exp = json(`data/samples/${id}/expected.json`);
  const bill = applyConfirmations(sampleDraft(id), exp.confirm);
  const r = analyze(bill, snap);
  check(`sample ${id}: headline ${exp.headline_cents}¢`, r.headline.amount_cents === exp.headline_cents, `got ${r.headline.amount_cents}`);
  const got = r.findings.map((f) => `${f.rule}:${[...f.line_ids].sort().join('+')}`).sort().join(' ');
  const want = (exp.findings as { rule: string; lines: string[] }[]).map((f) => `${f.rule}:${[...f.lines].sort().join('+')}`).sort().join(' ');
  check(`sample ${id}: findings`, got === want, `got [${got}] want [${want}]`);
  if (exp.demo_edit) {
    const e = exp.demo_edit;
    const r2 = analyze(editLine(bill, e.line, e.field, e.to), snap);
    const amounts = (fs: { rule: string; lines?: string[]; line_ids?: string[]; amount_cents: number | null }[]) =>
      fs.map((f) => `${f.rule}:${(f.lines ?? f.line_ids ?? []).join('+')}:${f.amount_cents}`).sort().join(' ');
    check(`sample ${id}: demo edit ${e.line} ${e.field} ${e.from}→${e.to} → headline ${e.after.headline_cents}¢`, r2.headline.amount_cents === e.after.headline_cents, `got ${r2.headline.amount_cents}`);
    check(`sample ${id}: demo edit findings and amounts`, amounts(r2.findings) === amounts(e.after.findings), `got [${amounts(r2.findings)}]`);
  }
}
let envRefs: string[] = [];
try {
  envRefs = execFileSync('grep', ['-rhoE', 'process\\.env\\.[A-Z_]+', 'app', 'lib', 'components'], { encoding: 'utf8' }).split('\n').filter(Boolean).filter((x) => x !== 'process.env.NODE_ENV');
} catch { /* grep exits 1 when nothing matches */ }
check('no keys: app code reads no environment variables', envRefs.length === 0, envRefs.join(', '));

// 4 · Eval: re-run into a temp dir; must pass and match the committed report and every number quoted in the film kit.
const out = mkdtempSync(path.join(tmpdir(), 'eval-'));
type Report = { passed: number; dataset_hash: string; totals: { tp: number; fp: number; fn: number }; rows: unknown[] };
let fresh: Report | null = null;
try {
  execFileSync(process.execPath, ['--import', 'tsx', 'scripts/eval/run.ts'], { env: { ...process.env, EVAL_OUT: out }, stdio: 'pipe' });
  fresh = json(`${out}/latest.json`);
} catch { /* reported below */ }
const committed: Report = json('reports/eval/latest.json');
const n = fresh?.rows.length ?? 0;
check('eval: all cases pass now', !!fresh && fresh.passed === n, fresh ? `${fresh.passed}/${n}` : 'eval run failed');
check('eval: committed report matches a fresh run', !!fresh && committed.dataset_hash === fresh.dataset_hash && committed.passed === fresh.passed
  && JSON.stringify(committed.totals) === JSON.stringify(fresh.totals), 'run pnpm eval and commit reports/eval');
if (fresh) {
  const kitText = KIT.filter((f) => existsSync(`docs/demo/${f}`)).map((f) => [f, readFileSync(`docs/demo/${f}`, 'utf8')] as const);
  const bad: string[] = [];
  for (const [f, text] of kitText) {
    // "47 synthetic test bills" / "47/47 pass" / "0 false alarms" must equal the fresh run (3 = the demo samples).
    for (const m of text.matchAll(/\b(\d+)\s+(?:synthetic\s+)?(?:test\s+|evaluation\s+)?bills\b/gi)) if (Number(m[1]) !== n && Number(m[1]) !== 3) bad.push(`${f}: "${m[0]}"`);
    for (const m of text.matchAll(/\b(\d+)\s*(?:\/|of)\s*(\d+)\s+(?:pass|cases|bills|matched)/gi)) if (Number(m[1]) !== fresh.passed || Number(m[2]) !== n) bad.push(`${f}: "${m[0]}"`);
    for (const m of text.matchAll(/\b(\d+)\s+false (?:alarms|positives)\b/gi)) if (Number(m[1]) !== fresh.totals.fp) bad.push(`${f}: "${m[0]}"`);
  }
  check('film kit: quoted eval numbers match the fresh run', bad.length === 0, bad.join(' | '));
  check('film kit: narration quotes the eval case count', kitText.some(([f, t]) => f === 'NARRATION.md' && t.includes(String(n))), `expected "${n}" in NARRATION.md`);
}

// 5 · Optional deployment probe.
const url = process.argv.find((a) => a.startsWith('--url='))?.slice(6);
async function probe() {
  if (!url) return;
  for (const p of ['/', '/upload', '/confirm', '/results', '/letter', '/about-the-data', '/samples/A/bill.pdf', '/vendor/tesseract/worker.min.js']) {
    try { const r = await fetch(url + p); check(`deploy ${p}`, r.status === 200, `HTTP ${r.status}`); } catch (e) { check(`deploy ${p}`, false, String(e)); }
  }
  try {
    const r = await fetch(url + '/');
    check('deploy: CSP header', (r.headers.get('content-security-policy') ?? '').includes("default-src 'self'"));
  } catch (e) { check('deploy: CSP header', false, String(e)); }
}

probe().then(() => {
  const w = Math.max(...results.map((r) => r.name.length));
  for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name.padEnd(w)}  ${r.ok ? '' : r.detail}`);
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\ndemo:check ${failed ? 'FAILED' : 'passed'}: ${results.length - failed}/${results.length}${url ? ` (incl. ${url})` : ''}`);
  process.exit(failed ? 1 : 0);
});

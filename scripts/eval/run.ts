/**
 * pnpm eval — runs the deterministic engine over the predeclared synthetic eval set (scripts/eval/cases.ts)
 * and scores per rule: TP / FP / FN, expected-abstention hits, headline exactness. Writes reports/eval/.
 * Truth is never derived from engine output; a disagreement is either an engine bug or a documented label fix.
 */
import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { analyze, DEFAULT_CONFIG, ENGINE_VERSION } from '../../lib/engine';
import { RULE_IDS } from '../../lib/engine/types';
import { ReferenceSnapshot } from '../../lib/schema/reference';
import { Bill } from '../../lib/schema/bill';
import { testSnapshot } from '../../tests/engine/fixtures';
import { buildCases, GENERATOR_SEED } from './cases';

const pub = ReferenceSnapshot.parse(JSON.parse(readFileSync('data/seed/reference-snapshot.json', 'utf8')));
const fix = testSnapshot();
const cases = buildCases(pub, fix);
for (const c of cases) Bill.parse(c.bill); // every eval bill is schema-valid

const key = (rule: string, variant: string | null | undefined, lines: string[]) => `${rule}|${rule === 'R4' ? (variant ?? '') : ''}|${[...lines].sort().join(',')}`;
type Tally = { tp: number; fp: number; fn: number; abstain_expected: number; abstain_hit: number };
const per: Record<string, Tally> = Object.fromEntries(RULE_IDS.map((r) => [r, { tp: 0, fp: 0, fn: 0, abstain_expected: 0, abstain_hit: 0 }]));
const rows: Array<Record<string, unknown>> = [];
let headlineOk = 0, cleanFalseFindings = 0, cleanCases = 0;

for (const c of cases) {
  const r = analyze(c.bill, c.snapshot === 'public' ? pub : fix, DEFAULT_CONFIG);
  const got = new Set(r.findings.map((f) => key(f.rule, f.variant, f.line_ids)));
  const want = new Set(c.expected.map((t) => key(t.rule, t.variant, t.lines)));
  const fp: string[] = [], fn: string[] = [];
  for (const g of got) { const rule = g.split('|')[0]; if (want.has(g)) per[rule].tp++; else { per[rule].fp++; fp.push(g); } }
  for (const w of want) if (!got.has(w)) { per[w.split('|')[0]].fn++; fn.push(w); }
  const missedAbstain: string[] = [];
  for (const a of c.abstain) {
    per[a.rule].abstain_expected++;
    const hit = r.unchecked.some((u) => u.rule === a.rule && u.reason === a.reason && a.lines.every((l) => u.line_ids.includes(l)));
    if (hit) per[a.rule].abstain_hit++; else missedAbstain.push(`${a.rule}:${a.reason}:${a.lines.join(',')}`);
  }
  const hOk = r.headline.amount_cents === c.headline_cents;
  if (hOk) headlineOk++;
  if (c.clean) { cleanCases++; cleanFalseFindings += r.findings.length; }
  rows.push({ id: c.id, title: c.title, snapshot: c.snapshot, holdout: c.holdout, tags: c.tags, pass: !fp.length && !fn.length && !missedAbstain.length && hOk,
    fp, fn, missed_abstentions: missedAbstain, headline: { expected: c.headline_cents, got: r.headline.amount_cents } });
}

const sum = (k: keyof Tally) => Object.values(per).reduce((s, t) => s + t[k], 0);
const prec = (t: Tally) => (t.tp + t.fp ? t.tp / (t.tp + t.fp) : null);
const rec = (t: Tally) => (t.tp + t.fn ? t.tp / (t.tp + t.fn) : null);
const datasetHash = createHash('sha256').update(JSON.stringify(cases)).digest('hex').slice(0, 16);
let commit = 'unknown'; try { commit = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch {}
const dirty = (() => { try { return execSync('git status --porcelain lib scripts/eval', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim().length > 0; } catch { return true; } })();
const total = { tp: sum('tp'), fp: sum('fp'), fn: sum('fn'), abstain_expected: sum('abstain_expected'), abstain_hit: sum('abstain_hit') };
const report = {
  generated_by: 'scripts/eval/run.ts', commit, working_tree_dirty: dirty, engine_version: ENGINE_VERSION, dataset_hash: datasetHash, generator_seed: GENERATOR_SEED,
  public_snapshot: pub.snapshot_id, fixture_snapshot: fix.snapshot_id, config: { ...DEFAULT_CONFIG, supply_phrases: `${DEFAULT_CONFIG.supply_phrases.length} phrases` },
  cases: cases.length, holdout_cases: cases.filter((c) => c.holdout).length, fixture_cases: cases.filter((c) => c.snapshot === 'fixture').length,
  passed: rows.filter((r) => r.pass).length, headline_exact: headlineOk, clean_cases: cleanCases, clean_false_findings: cleanFalseFindings,
  totals: { ...total, precision: prec(total as Tally), recall: rec(total as Tally) },
  per_rule: Object.fromEntries(Object.entries(per).map(([k, t]) => [k, { ...t, precision: prec(t), recall: rec(t) }])),
  caveat: 'Synthetic bills authored by the project with predeclared truth. Measures rule logic against its own specification, not real-world accuracy. Fixture cases use a synthetic reference snapshot because the real PTP/OPPS files are not loaded.',
  rows,
};
/** EVAL_OUT lets demo:check re-run the eval without overwriting the committed report. */
const OUT = process.env.EVAL_OUT ?? 'reports/eval';
mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/latest.json`, JSON.stringify(report, null, 2) + '\n');
const pct = (x: number | null) => (x === null ? '—' : `${(x * 100).toFixed(0)}%`);
const md = [
  `# Engine evaluation — ${cases.length} synthetic bills`, '',
  `commit \`${commit}\`${dirty ? ' (working tree dirty)' : ''} · engine ${ENGINE_VERSION} · dataset \`${datasetHash}\` · public snapshot \`${pub.snapshot_id}\``, '',
  `> ${report.caveat}`, '',
  `**${report.passed}/${cases.length} cases pass** · headline exact ${headlineOk}/${cases.length} · clean controls ${cleanCases} with ${cleanFalseFindings} findings · holdout ${report.holdout_cases} · fixture-based ${report.fixture_cases}`, '',
  '| Rule | TP | FP | FN | Precision | Recall | Expected abstentions hit |', '|---|---|---|---|---|---|---|',
  ...Object.entries(per).map(([k, t]) => `| ${k} | ${t.tp} | ${t.fp} | ${t.fn} | ${pct(prec(t))} | ${pct(rec(t))} | ${t.abstain_hit}/${t.abstain_expected} |`),
  `| **All** | ${total.tp} | ${total.fp} | ${total.fn} | ${pct(prec(total as Tally))} | ${pct(rec(total as Tally))} | ${total.abstain_hit}/${total.abstain_expected} |`, '',
  '| Case | Pass | Notes |', '|---|---|---|',
  ...rows.map((r) => `| ${r.id}${r.holdout ? ' (holdout)' : ''} ${r.title} | ${r.pass ? 'yes' : '**no**'} | ${[...(r.fp as string[]).map((x) => 'FP ' + x), ...(r.fn as string[]).map((x) => 'FN ' + x), ...(r.missed_abstentions as string[]).map((x) => 'missed abstain ' + x), (r.headline as { expected: number; got: number }).expected !== (r.headline as { expected: number; got: number }).got ? `headline ${JSON.stringify(r.headline)}` : ''].filter(Boolean).join('; ')} |`),
].join('\n');
writeFileSync(`${OUT}/latest.md`, md + '\n');
console.log(`eval: ${report.passed}/${cases.length} pass · TP ${total.tp} FP ${total.fp} FN ${total.fn} · abstentions ${total.abstain_hit}/${total.abstain_expected} · headline ${headlineOk}/${cases.length} · dataset ${datasetHash} · commit ${commit}${dirty ? '+dirty' : ''}`);
for (const r of rows.filter((x) => !x.pass)) console.log('  FAIL', r.id, JSON.stringify({ fp: r.fp, fn: r.fn, abstain: r.missed_abstentions, headline: r.headline }));
process.exit(report.passed === cases.length ? 0 : 1);

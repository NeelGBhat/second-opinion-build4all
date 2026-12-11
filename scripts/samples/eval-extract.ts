/**
 * Live extraction eval on synthetic samples. For each data/samples/<id>/ with spec.json, bill.pdf
 * and bill.png: run the PDF text path on bill.pdf, OCR on bill.png (and on bill-scan.pdf when
 * present), align rows by page/order to the spec, and report field-level exact matches.
 * Never reads cached extractions. Results describe transcription of these synthetic renders only.
 *
 * Usage: node --import tsx scripts/samples/eval-extract.ts [id ...]
 * Output: reports/extraction/latest.json and reports/extraction/latest.md
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { extractDocument } from '../../lib/extraction/index';
import { nodeRuntime } from '../../lib/extraction/runtime-node';
import { COMPARED_FIELDS, compareToSpec, type Comparison, type ComparedField } from './compare';
import { SAMPLES_DIR, loadSpec } from './spec';

const REPORT_DIR = path.join(process.cwd(), 'reports', 'extraction');
const HEADLINE: ComparedField[] = ['code', 'date', 'qty', 'unit_price', 'amount'];

type PathName = 'pdf_text:bill.pdf' | 'ocr:bill.png' | 'ocr:bill-scan.pdf';
const PATHS: { name: PathName; file: string; type: string; optional: boolean }[] = [
  { name: 'pdf_text:bill.pdf', file: 'bill.pdf', type: 'application/pdf', optional: false },
  { name: 'ocr:bill.png', file: 'bill.png', type: 'image/png', optional: false },
  { name: 'ocr:bill-scan.pdf', file: 'bill-scan.pdf', type: 'application/pdf', optional: true },
];

interface RunReport {
  path: PathName;
  method: string | null;
  error: string | null;
  total_ms: number;
  ocr_page_ms: number[];
  ocr_mean_confidence: number[];
  expected_rows: number;
  aligned_rows: number;
  dropped_rows: { page: number; row: number }[];
  extra_rows: { page: number; row: number }[];
  /** exact / expected rows (dropped rows count as misses). */
  fields: Record<ComparedField, { exact: number; of_expected: number; rate: number; nulls: number }>;
  totals_exact: string;
  warnings_by_code: Record<string, number>;
  mismatches: Partial<Record<ComparedField, Comparison['fields'][ComparedField]['mismatches']>>;
}

function gitHead(): string | null {
  try { return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return null; }
}

function pkgVersion(name: string): string | null {
  try { return JSON.parse(readFileSync(path.join(process.cwd(), 'node_modules', name, 'package.json'), 'utf8')).version; } catch { return null; }
}

async function runOne(id: string, p: (typeof PATHS)[number]): Promise<RunReport> {
  const { spec, dir } = loadSpec(id);
  const t0 = performance.now();
  const empty = Object.fromEntries(COMPARED_FIELDS.map((f) => [f, { exact: 0, of_expected: 0, rate: 0, nulls: 0 }])) as RunReport['fields'];
  const base: RunReport = {
    path: p.name, method: null, error: null, total_ms: 0, ocr_page_ms: [], ocr_mean_confidence: [], expected_rows: spec.rows.length,
    aligned_rows: 0, dropped_rows: [], extra_rows: [], fields: empty, totals_exact: '0/0', warnings_by_code: {}, mismatches: {},
  };
  try {
    const result = await extractDocument(new Uint8Array(readFileSync(path.join(dir, p.file))), { runtime: nodeRuntime(), declaredType: p.type });
    const c = compareToSpec(spec, result.lines, result.printedTotals);
    const totalsList = Object.values(c.totals).filter((t) => t.expected !== null || t.got !== null);
    const warnings: Record<string, number> = {};
    for (const w of result.warnings) warnings[w.code] = (warnings[w.code] ?? 0) + 1;
    return {
      ...base,
      method: result.method,
      total_ms: Math.round(performance.now() - t0),
      ocr_page_ms: result.timings.ocrPageMs.map(Math.round),
      ocr_mean_confidence: result.ocrConfidence.map((x) => Math.round(x * 10) / 10),
      aligned_rows: c.alignedRows,
      dropped_rows: c.dropped,
      extra_rows: c.extra,
      fields: Object.fromEntries(COMPARED_FIELDS.map((f) => [f, {
        exact: c.fields[f].exact, of_expected: c.expectedRows, rate: c.expectedRows ? c.fields[f].exact / c.expectedRows : 0, nulls: c.fields[f].nulls,
      }])) as RunReport['fields'],
      totals_exact: `${totalsList.filter((t) => t.exact).length}/${totalsList.length}`,
      warnings_by_code: warnings,
      mismatches: Object.fromEntries(COMPARED_FIELDS.filter((f) => c.fields[f].mismatches.length).map((f) => [f, c.fields[f].mismatches])),
    };
  } catch (e) {
    const err = e as { code?: string; message?: string };
    return { ...base, total_ms: Math.round(performance.now() - t0), error: `${err.code ?? 'error'}: ${err.message ?? String(e)}` };
  }
}

function md(report: Awaited<ReturnType<typeof buildReport>>): string {
  const pct = (r: number) => `${(r * 100).toFixed(1)}%`;
  const out: string[] = [
    '# Extraction eval: field match on synthetic samples',
    '',
    `Generated ${report.generated_at} · git ${report.git_head ?? '(no commit)'} · pdfjs-dist ${report.versions['pdfjs-dist']} · tesseract.js ${report.versions['tesseract.js']}`,
    '',
    '> Measures how exactly the live PDF-text and OCR paths transcribe these synthetic, machine-rendered statements',
    '> (row-aligned by page/order against spec.json). It is not a general OCR accuracy figure and says nothing about rule results.',
    '',
  ];
  for (const s of report.samples) {
    out.push(`## ${s.id}${s.fixture ? ' (test fixture, excluded from aggregate)' : ''}`, '');
    if (s.skipped) { out.push(`Skipped: ${s.skipped}`, ''); continue; }
    out.push('| path | rows (aligned/expected) | dropped | extra | code | date | qty | unit_price | amount | null cells | totals | OCR ms/page | time |',
      '|---|---|---|---|---|---|---|---|---|---|---|---|---|');
    for (const r of s.runs) {
      if (r.error) { out.push(`| ${r.path} | error: ${r.error} |||||||||||| `); continue; }
      const nulls = HEADLINE.reduce((n, f) => n + r.fields[f].nulls, 0);
      out.push(`| ${r.path} | ${r.aligned_rows}/${r.expected_rows} | ${r.dropped_rows.length} | ${r.extra_rows.length} | `
        + HEADLINE.map((f) => `${r.fields[f].exact}/${r.fields[f].of_expected}`).join(' | ')
        + ` | ${nulls} | ${r.totals_exact} | ${r.ocr_page_ms.join(', ') || '–'} | ${r.total_ms} ms |`);
    }
    const mism = s.runs.flatMap((r) => Object.entries(r.mismatches).flatMap(([f, list]) => (list ?? []).map((m) => `- ${r.path} p${m.page} r${m.row} ${f}: expected \`${m.expected}\`, got \`${m.got}\``)));
    if (mism.length) out.push('', '<details><summary>Mismatches</summary>', '', ...mism, '', '</details>');
    out.push('');
  }
  out.push('## Aggregate (non-fixture samples)', '');
  if (!report.aggregate.length) out.push('No non-fixture samples with spec.json + bill.pdf + bill.png yet.');
  else {
    out.push('| path | rows | dropped | ' + HEADLINE.join(' | ') + ' |', '|---|---|---|' + HEADLINE.map(() => '---').join('|') + '|');
    for (const a of report.aggregate) out.push(`| ${a.path} | ${a.aligned}/${a.expected} | ${a.dropped} | ` + HEADLINE.map((f) => `${a.fields[f]}/${a.expected} (${pct(a.expected ? a.fields[f] / a.expected : 0)})`).join(' | ') + ' |');
  }
  return out.join('\n') + '\n';
}

async function buildReport(ids: string[]) {
  const samples: { id: string; fixture: boolean; skipped: string | null; runs: RunReport[] }[] = [];
  for (const id of ids) {
    const dir = path.join(SAMPLES_DIR, id);
    const fixture = id.startsWith('_');
    const missing = ['spec.json', 'bill.pdf', 'bill.png'].filter((f) => !existsSync(path.join(dir, f)));
    if (missing.length) { samples.push({ id, fixture, skipped: `missing ${missing.join(', ')}`, runs: [] }); continue; }
    const metaPath = path.join(dir, 'render-meta.json');
    if (existsSync(metaPath)) {
      const meta = JSON.parse(readFileSync(metaPath, 'utf8'));
      const hash = createHash('sha256').update(readFileSync(path.join(dir, 'spec.json'))).digest('hex');
      if (meta.spec_sha256 !== hash) { samples.push({ id, fixture, skipped: 'spec.json changed since render; re-run samples:render', runs: [] }); continue; }
    }
    const runs: RunReport[] = [];
    for (const p of PATHS) {
      if (p.optional && !existsSync(path.join(dir, p.file))) continue;
      const r = await runOne(id, p);
      runs.push(r);
      console.log(`${id} ${p.name}: ${r.error ?? `${r.aligned_rows}/${r.expected_rows} rows, code ${r.fields.code.exact}, amount ${r.fields.amount.exact}, ${r.total_ms} ms`}`);
    }
    samples.push({ id, fixture, skipped: null, runs });
  }
  const aggregate = PATHS.map((p) => {
    const runs = samples.filter((s) => !s.fixture).flatMap((s) => s.runs.filter((r) => r.path === p.name && !r.error));
    if (!runs.length) return null;
    return {
      path: p.name,
      expected: runs.reduce((n, r) => n + r.expected_rows, 0),
      aligned: runs.reduce((n, r) => n + r.aligned_rows, 0),
      dropped: runs.reduce((n, r) => n + r.dropped_rows.length, 0),
      fields: Object.fromEntries(COMPARED_FIELDS.map((f) => [f, runs.reduce((n, r) => n + r.fields[f].exact, 0)])) as Record<ComparedField, number>,
    };
  }).filter((x): x is NonNullable<typeof x> => x !== null);
  return {
    generated_at: new Date().toISOString(),
    git_head: gitHead(),
    node: process.version,
    versions: { 'pdfjs-dist': pkgVersion('pdfjs-dist'), 'tesseract.js': pkgVersion('tesseract.js') },
    scope: 'Field-level exact match of live extraction against synthetic sample specs. Not a general OCR accuracy measure; not engine/rule results.',
    samples,
    aggregate,
  };
}

async function main() {
  const args = process.argv.slice(2);
  const ids = args.length ? args : (existsSync(SAMPLES_DIR) ? readdirSync(SAMPLES_DIR, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort() : []);
  const report = await buildReport(ids);
  mkdirSync(REPORT_DIR, { recursive: true });
  writeFileSync(path.join(REPORT_DIR, 'latest.json'), JSON.stringify(report, null, 2) + '\n');
  writeFileSync(path.join(REPORT_DIR, 'latest.md'), md(report));
  console.log(`wrote reports/extraction/latest.{json,md} (${report.samples.length} sample dir(s))`);
  const failed = report.samples.some((s) => s.runs.some((r) => r.error));
  process.exit(failed ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });

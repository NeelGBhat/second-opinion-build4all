/**
 * Produce data/samples/<id>/extraction.json: the cached extraction the app loads for the demo
 * samples. It is made by the live pdf_text path on bill.pdf and refused unless every printed
 * field round-trips against spec.json. Lines carry provenance.source = 'sample_cache'.
 *
 * Usage: node --import tsx scripts/samples/cache-extract.ts <id ...> | --all
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { Bill } from '../../lib/schema/bill';
import { extractDocument } from '../../lib/extraction/index';
import { nodeRuntime } from '../../lib/extraction/runtime-node';
import { COMPARED_FIELDS, compareToSpec } from './compare';
import { listSampleIds } from './render';
import { loadSpec } from './spec';

async function cacheOne(id: string): Promise<void> {
  const { spec, raw, dir } = loadSpec(id);
  const pdfPath = path.join(dir, 'bill.pdf');
  if (!existsSync(pdfPath)) throw new Error(`[${id}] bill.pdf missing; run samples:render first`);
  const meta = JSON.parse(readFileSync(path.join(dir, 'render-meta.json'), 'utf8'));
  const specHash = createHash('sha256').update(raw).digest('hex');
  if (meta.spec_sha256 !== specHash) throw new Error(`[${id}] spec.json changed since render; run samples:render first`);

  const r = await extractDocument(new Uint8Array(readFileSync(pdfPath)), { runtime: nodeRuntime(), declaredType: 'application/pdf' });
  if (r.method !== 'pdf_text') throw new Error(`[${id}] expected pdf_text, got ${r.method}`);
  const c = compareToSpec(spec, r.lines, r.printedTotals);
  const problems = [
    ...c.dropped.map((d) => `dropped p${d.page} r${d.row}`),
    ...c.extra.map((d) => `extra p${d.page} r${d.row}`),
    ...COMPARED_FIELDS.flatMap((f) => c.fields[f].mismatches.map((m) => `p${m.page} r${m.row} ${f}: expected ${m.expected} got ${m.got}`)),
    ...Object.entries(c.totals).filter(([, t]) => !t.exact).map(([k, t]) => `totals.${k}: expected ${t.expected} got ${t.got}`),
  ];
  if (problems.length) throw new Error(`[${id}] pdf_text does not round-trip:\n  ${problems.join('\n  ')}`);

  const lines = r.lines.map((l) => ({ ...l, provenance: { ...l.provenance, source: 'sample_cache' as const } }));
  // Validate the lines against the shared contract (wrapped in a minimal bill).
  Bill.shape.lines.parse(lines);
  const out = {
    id,
    spec_sha256: specHash,
    produced_from: 'bill.pdf',
    produced_by: 'pdf_text (scripts/samples/cache-extract.ts)',
    pdfjs_dist: JSON.parse(readFileSync(path.join(process.cwd(), 'node_modules', 'pdfjs-dist', 'package.json'), 'utf8')).version,
    modifiers_visible: r.table.hasModifierColumn,
    page_count: r.pageCount,
    lines,
    totals: r.totals,
    printed_totals: r.printedTotals,
    warnings: r.warnings,
  };
  writeFileSync(path.join(dir, 'extraction.json'), JSON.stringify(out, null, 2) + '\n');
  console.log(`cached ${id}: ${lines.length} line(s), round-trip exact → data/samples/${id}/extraction.json`);
}

async function main() {
  const args = process.argv.slice(2);
  if (!args.length) { console.error('usage: node --import tsx scripts/samples/cache-extract.ts <id ...> | --all'); process.exit(2); }
  const ids = args[0] === '--all' ? listSampleIds().filter((id) => !id.startsWith('_')) : args;
  let failed = false;
  for (const id of ids) {
    try { await cacheOne(id); } catch (e) { failed = true; console.error((e as Error).message); }
  }
  process.exit(failed ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });

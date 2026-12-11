/**
 * Live OCR on the rendered fixture (fresh Tesseract run each time; no cached extraction).
 * Requires public/vendor/tesseract/lang/eng.traineddata.gz (pnpm vendor:copy).
 * Thresholds are deliberately below 100%: codes and amounts ≥ 90% exact over expected rows.
 * Field numbers are printed so they can be recorded; they describe transcription only.
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BillLine } from '../../lib/schema/bill';
import { extractDocument } from '../../lib/extraction/index';
import { nodeRuntime } from '../../lib/extraction/runtime-node';
import { COMPARED_FIELDS, compareToSpec } from '../../scripts/samples/compare';
import { loadSpec } from '../../scripts/samples/spec';

const { spec, dir } = loadSpec('_fixture-render');
const LANG = path.join(process.cwd(), 'public', 'vendor', 'tesseract', 'lang', 'eng.traineddata.gz');

async function run(name: string, declaredType: string) {
  expect(existsSync(LANG), 'missing OCR language data: run `pnpm vendor:copy`').toBe(true);
  const result = await extractDocument(new Uint8Array(readFileSync(path.join(dir, name))), { runtime: nodeRuntime(), declaredType });
  const c = compareToSpec(spec, result.lines, result.printedTotals);
  const summary = Object.fromEntries(COMPARED_FIELDS.map((f) => [f, `${c.fields[f].exact}/${c.expectedRows}`]));
  console.log(`[ocr ${name}] rows ${c.alignedRows}/${c.expectedRows} dropped=${c.dropped.length} extra=${c.extra.length}`, summary,
    'pageMs', result.timings.ocrPageMs.map((m) => Math.round(m)), 'initMs', Math.round(result.timings.ocrInitMs ?? 0));
  return { result, c };
}

describe('OCR on the fixture', () => {
  it('bill.png (1700 px wide, both pages stacked)', async () => {
    const { result, c } = await run('bill.png', 'image/png');
    expect(result.method).toBe('ocr');
    expect(c.fields.code.exact / c.expectedRows).toBeGreaterThanOrEqual(0.9);
    expect(c.fields.amount.exact / c.expectedRows).toBeGreaterThanOrEqual(0.9);
    expect(c.extra).toEqual([]);
    for (const l of result.lines) { expect(() => BillLine.parse(l)).not.toThrow(); expect(l.provenance.source).toBe('ocr'); }
  }, 60_000);

  it('bill-scan.pdf (no text layer → pages rendered ≤ 2000 px and OCR’d)', async () => {
    const { result, c } = await run('bill-scan.pdf', 'application/pdf');
    expect(result.method).toBe('ocr');
    expect(result.ocrPages).toEqual([1, 2]);
    expect(result.warnings.map((w) => w.code)).toContain('no_text_layer');
    expect(c.fields.code.exact / c.expectedRows).toBeGreaterThanOrEqual(0.9);
    expect(c.fields.amount.exact / c.expectedRows).toBeGreaterThanOrEqual(0.9);
  }, 60_000);

  it('cancels promptly via AbortSignal with a typed error', async () => {
    const ac = new AbortController();
    const p = extractDocument(new Uint8Array(readFileSync(path.join(dir, 'bill.png'))), { runtime: nodeRuntime(), signal: ac.signal });
    setTimeout(() => ac.abort(), 50);
    await expect(p).rejects.toMatchObject({ code: 'aborted' });
  }, 30_000);

  it('times out with a typed error', async () => {
    const p = extractDocument(new Uint8Array(readFileSync(path.join(dir, 'bill.png'))), { runtime: nodeRuntime(), timeoutMs: 30 });
    await expect(p).rejects.toMatchObject({ code: 'timeout' });
  }, 30_000);
});

/**
 * Integration: fixture spec → rendered PDF (text-native) → PDF.js text → layout → BillLine[].
 * Every printed field must round-trip exactly.
 *
 * The rendered fixture is committed (data/samples/_fixture-render/). The test fails if spec.json
 * changed since rendering. Set RENDER_FIXTURE=1 to re-render first (needs Playwright Chromium,
 * which cannot launch inside the macOS command sandbox).
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { BillLine } from '../../lib/schema/bill';
import { extractDocument, type ExtractionResult } from '../../lib/extraction/index';
import { extractPdfText, openPdf } from '../../lib/extraction/pdf-text';
import { nodeRuntime } from '../../lib/extraction/runtime-node';
import { COMPARED_FIELDS, compareToSpec } from '../../scripts/samples/compare';
import { WATERMARK_EN, WATERMARK_ES } from '../../scripts/samples/render';
import { loadSpec } from '../../scripts/samples/spec';

const ID = '_fixture-render';
const { spec, raw, dir } = loadSpec(ID);
const file = (name: string) => path.join(dir, name);

describe('fixture render → pdf_text round trip', () => {
  let result: ExtractionResult;

  beforeAll(async () => {
    if (process.env.RENDER_FIXTURE === '1') {
      const { chromium } = await import('@playwright/test');
      const { renderSample } = await import('../../scripts/samples/render');
      const browser = await chromium.launch();
      try { await renderSample(ID, browser); } finally { await browser.close(); }
    }
    result = await extractDocument(new Uint8Array(readFileSync(file('bill.pdf'))), { runtime: nodeRuntime(), declaredType: 'application/pdf' });
  });

  it('rendered artifacts match the current spec', () => {
    const meta = JSON.parse(readFileSync(file('render-meta.json'), 'utf8'));
    expect(meta.spec_sha256, 'spec.json changed: re-run `node --import tsx scripts/samples/render.ts _fixture-render`').toBe(createHash('sha256').update(raw).digest('hex'));
  });

  it('uses the text layer, not OCR', () => {
    expect(result.method).toBe('pdf_text');
    expect(result.ocrPages).toEqual([]);
    expect(result.pageCount).toBe(2);
  });

  it('round-trips every printed field exactly, with page/row alignment', () => {
    const c = compareToSpec(spec, result.lines, result.printedTotals);
    expect(c.dropped).toEqual([]);
    expect(c.extra).toEqual([]);
    for (const f of COMPARED_FIELDS) expect({ f, mismatches: c.fields[f].mismatches }).toEqual({ f, mismatches: [] });
    for (const [k, v] of Object.entries(c.totals)) expect({ k, ...v }).toMatchObject({ k, exact: true });
  });

  it('produces schema-valid lines with normalised values and no warnings', () => {
    for (const l of result.lines) expect(() => BillLine.parse(l)).not.toThrow();
    expect(result.lines.map((l) => [l.id, l.kind, l.service_date, l.code, l.quantity, l.unit_price_cents, l.amount_cents])).toEqual([
      ['L1', 'charge', '2026-11-02', 'G0380', '1', 124800, 124800],
      ['L2', 'charge', '2026-11-02', 'J1885', '2', 10233, 20466],
      ['L3', 'charge', '2026-11-02', 'J1885', '2', 10233, 20466],
      ['L4', 'charge', '2026-11-02', 'J2405', '4', 1875, 5700], // printed 57.00 kept (deliberate mistake)
      ['L5', 'charge', '2026-11-02', 'J7050', '1', 9640, 9640],
      ['L6', 'charge', '2026-11-03', 'A4216', '3', 1210, 3630],
      ['L7', 'adjustment', '2026-11-03', null, null, null, -2500],
    ]);
    expect(result.lines.every((l) => l.provenance.source === 'pdf_text' && l.modifiers_visible)).toBe(true);
    expect(result.lines[0].modifiers).toEqual(['25']);
    expect(result.totals).toEqual({ total_charges_cents: 184702, adjustments_cents: -2500, payments_cents: null, balance_due_cents: 182202 });
    expect(result.warnings).toEqual([]);
  });

  it('every page carries the EN + ES watermark, page numbering and the not-issued line; no logo', async () => {
    const html = readFileSync(file('bill.html'), 'utf8');
    expect(html).not.toMatch(/<img|<svg|logo/i);
    const runtime = nodeRuntime();
    const pdfjs = await runtime.loadPdfjs();
    const doc = await openPdf(pdfjs, new Uint8Array(readFileSync(file('bill.pdf'))));
    const pages = await extractPdfText(pdfjs, doc);
    await doc.loadingTask.destroy();
    expect(pages).toHaveLength(2);
    for (const p of pages) {
      const text = p.words.map((w) => w.text).join('\n');
      expect(text).toContain(WATERMARK_EN);
      expect(text).toContain(WATERMARK_ES);
      expect(text).toContain('ITEMIZED STATEMENT (SYNTHETIC)');
      expect(text).toContain(`Page ${p.page} of 2`);
      expect(text).toMatch(/Facility named for price-reference matching: Washington Hospital, Fremont CA\. This document was not issued by that/);
    }
  });
});

/**
 * extractDocument: file → table → BillLine[] in the browser (or Node for evals).
 * PDF with a text layer → PDF.js text; scanned PDF pages and images → Tesseract OCR.
 * Nothing leaves the device and nothing is cached.
 */
import type { BillLine, Totals } from '../schema/bill';
import { abortErrorFrom, throwIfAborted } from './errors';
import { extractTable, mergeWords, quantityCells } from './layout';
import { MAX_PAGES, OCR_MAX_SIDE_PX, TIMEOUT_MS, validateUpload } from './limits';
import { OcrSession, canvasToOcrImage, prepareImageForOcr, type OcrImage, type OcrProgress } from './ocr';
import { closePdf, extractPdfText, openPdf, renderPageForOcr } from './pdf-text';
import { browserRuntime, type ExtractionRuntime } from './runtime';
import { tableToBill } from './to-bill';
import type { ExtractedTable, ExtractionSource, ExtractionWarning, TotalsKey, WordBox } from './types';

export type { ExtractedTable, ExtractionWarning, WordBox } from './types';
export { ExtractionError, isExtractionError } from './errors';
export { LIMITS, ACCEPT_ATTRIBUTE } from './limits';

export type ExtractionStage = 'validating' | 'reading_pdf' | 'loading_ocr' | 'rendering_page' | 'recognizing' | 'building_table' | 'done';

export interface ExtractionProgress {
  stage: ExtractionStage;
  /** Overall 0..1 (approximate). */
  progress: number;
  page?: number;
  pageCount?: number;
}

export interface ExtractOptions {
  signal?: AbortSignal;
  onProgress?: (p: ExtractionProgress) => void;
  /** Declared MIME type (e.g. File.type); contents are sniffed regardless. */
  declaredType?: string;
  runtime?: ExtractionRuntime;
  /** Override the overall time limit (ms). */
  timeoutMs?: number;
}

export interface ExtractionTimings {
  totalMs: number;
  pdfTextMs: number | null;
  ocrInitMs: number | null;
  /** OCR time per recognised page (render + recognise), in page order. */
  ocrPageMs: number[];
  layoutMs: number;
}

export interface ExtractionResult {
  method: ExtractionSource;
  pageCount: number;
  /** Physical pages read with OCR (empty for a text-layer PDF). */
  ocrPages: number[];
  table: ExtractedTable;
  lines: BillLine[];
  totals: Totals;
  printedTotals: Record<TotalsKey, string | null>;
  warnings: ExtractionWarning[];
  timings: ExtractionTimings;
  /** Mean Tesseract word confidence per OCR page (engine self-report, not accuracy). */
  ocrConfidence: number[];
}

async function toBytes(input: Blob | ArrayBuffer | Uint8Array): Promise<Uint8Array> {
  if (input instanceof Uint8Array) return input;
  if (input instanceof ArrayBuffer) return new Uint8Array(input);
  return new Uint8Array(await input.arrayBuffer());
}

function combineSignals(user: AbortSignal | undefined, timeoutMs: number): AbortSignal {
  const timeout = AbortSignal.timeout(timeoutMs);
  return user ? AbortSignal.any([user, timeout]) : timeout;
}

export async function extractDocument(input: Blob | ArrayBuffer | Uint8Array, opts: ExtractOptions = {}): Promise<ExtractionResult> {
  const t0 = performance.now();
  const runtime = opts.runtime ?? browserRuntime;
  const signal = combineSignals(opts.signal, opts.timeoutMs ?? TIMEOUT_MS);
  const report = (p: ExtractionProgress) => opts.onProgress?.(p);
  report({ stage: 'validating', progress: 0 });

  const bytes = await toBytes(input);
  const declared = opts.declaredType ?? (typeof Blob !== 'undefined' && input instanceof Blob ? input.type : undefined);
  const upload = validateUpload(bytes, declared);
  throwIfAborted(signal);

  const words: WordBox[] = [];
  const warnings: ExtractionWarning[] = [];
  const ocrPages: number[] = [];
  const ocrPageMs: number[] = [];
  const ocrConfidence: number[] = [];
  let pdfTextMs: number | null = null;
  let ocrInitMs: number | null = null;
  let pageCount = 1;
  let ocr: OcrSession | null = null;

  const startOcr = async (base: number, span: number, pages: number) => {
    report({ stage: 'loading_ocr', progress: base });
    const ti = performance.now();
    let current = 0;
    const onProgress = (p: OcrProgress) => {
      if (p.status === 'recognizing text') {
        report({ stage: 'recognizing', progress: base + span * ((current + p.progress) / pages), page: p.page, pageCount });
      }
    };
    ocr = await OcrSession.create(runtime.ocrAssets, { onProgress, signal });
    ocrInitMs = performance.now() - ti;
    return { session: ocr as OcrSession, advance: () => { current++; } };
  };

  try {
    if (upload.type === 'application/pdf') {
      report({ stage: 'reading_pdf', progress: 0.05 });
      const pdfjs = await runtime.loadPdfjs();
      const tp = performance.now();
      const doc = await openPdf(pdfjs, bytes, { workerSrc: runtime.pdfWorkerSrc, wasmUrl: runtime.pdfWasmUrl, signal });
      try {
        pageCount = doc.numPages;
        const pages = await extractPdfText(pdfjs, doc, signal);
        pdfTextMs = performance.now() - tp;
        const scanned = pages.filter((p) => !p.hasTextLayer).map((p) => p.page);
        for (const p of pages) if (p.hasTextLayer) words.push(...p.words);
        if (scanned.length) {
          warnings.push({ code: 'no_text_layer', message: `Page${scanned.length > 1 ? 's' : ''} ${scanned.join(', ')} had no text layer and ${scanned.length > 1 ? 'were' : 'was'} read with text recognition.` });
          const toRead = scanned.slice(0, MAX_PAGES);
          const { session, advance } = await startOcr(0.15, 0.8, toRead.length);
          for (const n of toRead) {
            const tpage = performance.now();
            report({ stage: 'rendering_page', progress: 0.15 + 0.8 * (ocrPages.length / toRead.length), page: n, pageCount });
            const rendered = await renderPageForOcr(doc, n, OCR_MAX_SIDE_PX, signal);
            try {
              const res = await recognizeWithQuantityPass(session, canvasToOcrImage(rendered.canvas), n, signal);
              // Back to PDF points so text and OCR pages share one coordinate system.
              for (const w of res.words) words.push({ ...w, x0: w.x0 / rendered.scale, x1: w.x1 / rendered.scale, y0: w.y0 / rendered.scale, y1: w.y1 / rendered.scale });
              ocrConfidence.push(res.meanConfidence);
            } finally {
              rendered.release();
            }
            ocrPages.push(n);
            ocrPageMs.push(performance.now() - tpage);
            advance();
          }
        }
      } finally {
        await closePdf(doc);
      }
    } else {
      const { session } = await startOcr(0.05, 0.9, 1);
      const tpage = performance.now();
      const prepared = await prepareImageForOcr(bytes, upload.type);
      const res = await recognizeWithQuantityPass(session, prepared.image, 1, signal);
      for (const w of res.words) words.push({ ...w, x0: w.x0 / prepared.scale, x1: w.x1 / prepared.scale, y0: w.y0 / prepared.scale, y1: w.y1 / prepared.scale });
      ocrConfidence.push(res.meanConfidence);
      ocrPages.push(1);
      ocrPageMs.push(performance.now() - tpage);
    }
  } catch (e) {
    if (signal.aborted) throw abortErrorFrom(signal);
    throw e;
  } finally {
    if (ocr) await (ocr as OcrSession).terminate();
  }

  throwIfAborted(signal);
  report({ stage: 'building_table', progress: 0.97 });
  const tl = performance.now();
  const table = extractTable(words);
  const method: ExtractionSource = ocrPages.length ? 'ocr' : 'pdf_text';
  const bill = tableToBill(table, method);
  // Per-line source: rows from OCR'd PDF pages are 'ocr' even in a mostly-text PDF.
  if (method === 'ocr' && upload.type === 'application/pdf') {
    bill.lines.forEach((l, i) => { l.provenance.source = ocrPages.includes(table.rows[i].physicalPage) ? 'ocr' : 'pdf_text'; });
  }
  const layoutMs = performance.now() - tl;
  for (const [i, c] of ocrConfidence.entries()) {
    if (c < 60) warnings.push({ code: 'low_ocr_confidence', message: `Text recognition was unsure on page ${ocrPages[i]}; check every value against the paper bill.`, page: ocrPages[i] });
  }
  report({ stage: 'done', progress: 1 });
  return {
    method,
    pageCount,
    ocrPages,
    table,
    lines: bill.lines,
    totals: bill.totals,
    printedTotals: bill.printedTotals,
    warnings: [...warnings, ...table.warnings, ...bill.warnings],
    timings: { totalMs: performance.now() - t0, pdfTextMs, ocrInitMs, ocrPageMs, layoutMs },
    ocrConfidence,
  };
}

/** Re-exported for callers that need to rebuild from already-read words (e.g. tests, evals). */
export { extractTable } from './layout';
export { tableToBill, parseUsDate } from './to-bill';

/**
 * One OCR page plus a digits-only, single-line re-read of each QTY cell the first pass left empty:
 * sparse-text OCR drops lone digits in narrow columns. Re-read words only fill gaps (see mergeWords);
 * nothing the first pass read changes.
 */
async function recognizeWithQuantityPass(session: OcrSession, image: OcrImage, page: number, signal: AbortSignal) {
  const res = await session.recognize(image, page, signal);
  const cells = quantityCells(res.words);
  if (!cells.length) return res;
  const extra = [];
  for (const c of cells) extra.push(...await session.recognizeRegion(image, c, page, signal));
  return { ...res, words: mergeWords(res.words, extra, cells) };
}

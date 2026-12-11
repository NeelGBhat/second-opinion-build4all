/**
 * PDF.js text-layer extraction → word boxes (PDF points, top-left origin), plus rendering of
 * pages without a text layer for OCR. The PDF.js module is injected so the same code runs in
 * the browser (modern build + self-hosted worker) and in Node (legacy build, in-process worker).
 */
import type * as PdfjsLib from 'pdfjs-dist';
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
import { ExtractionError, abortErrorFrom, throwIfAborted } from './errors';
import { assertPageCount } from './limits';
import type { WordBox } from './types';

export type Pdfjs = typeof PdfjsLib;

export interface PdfOpenOptions {
  /** Browser: '/vendor/pdfjs/pdf.worker.min.mjs'. Node: leave undefined (in-process worker). */
  workerSrc?: string;
  /** Directory with PDF.js image-decoder wasm (JBIG2/JPX/ICC), e.g. '/vendor/pdfjs/wasm/'. */
  wasmUrl?: string;
  signal?: AbortSignal;
}

/** Fewer non-space characters than this on a page → treat the page as scanned (needs OCR). */
export const MIN_TEXT_CHARS = 20;

export async function openPdf(pdfjs: Pdfjs, bytes: Uint8Array, opts: PdfOpenOptions = {}): Promise<PDFDocumentProxy> {
  throwIfAborted(opts.signal);
  if (opts.workerSrc) pdfjs.GlobalWorkerOptions.workerSrc = opts.workerSrc;
  // PDF.js transfers (detaches) the buffer it is given; pass a copy so callers keep theirs.
  const task = pdfjs.getDocument({
    data: bytes.slice(),
    wasmUrl: opts.wasmUrl,
    disableFontFace: true,
    useSystemFonts: false,
    enableXfa: false,
    stopAtErrors: false,
    verbosity: 0,
  });
  const onAbort = () => { void task.destroy(); };
  opts.signal?.addEventListener('abort', onAbort, { once: true });
  try {
    const doc = await task.promise;
    try {
      assertPageCount(doc.numPages);
    } catch (e) {
      await closePdf(doc);
      throw e;
    }
    return doc;
  } catch (e) {
    if (opts.signal?.aborted) throw abortErrorFrom(opts.signal);
    if (e instanceof ExtractionError) throw e;
    const name = (e as { name?: string })?.name;
    if (name === 'PasswordException') {
      throw new ExtractionError('encrypted', 'This PDF is password-protected. Save an unlocked copy or take a screenshot.', { cause: e });
    }
    throw new ExtractionError('corrupt', 'This PDF could not be opened; it may be damaged or not a real PDF.', { cause: e });
  } finally {
    opts.signal?.removeEventListener('abort', onAbort);
  }
}

/** Free the document and its worker. */
export async function closePdf(doc: PDFDocumentProxy): Promise<void> {
  await doc.loadingTask.destroy().catch(() => {});
}

export interface PdfPageWords {
  page: number;
  /** Page size in PDF points. */
  width: number;
  height: number;
  words: WordBox[];
  /** Non-whitespace characters found in the text layer (horizontal text only). */
  charCount: number;
  hasTextLayer: boolean;
  /** Rotated/vertical text runs skipped (e.g. margin watermarks). */
  skippedRotated: number;
}

interface TextItemLike { str: string; transform: number[]; width: number; fontName: string }

function isTextItem(x: unknown): x is TextItemLike {
  return typeof x === 'object' && x !== null && 'str' in x && 'transform' in x;
}

/** Extract positioned text runs for one page. Runs are split on 2+ spaces into separate boxes. */
export async function extractPageWords(pdfjs: Pdfjs, page: PDFPageProxy): Promise<PdfPageWords> {
  const viewport = page.getViewport({ scale: 1 });
  const content = await page.getTextContent();
  const words: WordBox[] = [];
  let charCount = 0;
  let skippedRotated = 0;
  for (const item of content.items) {
    if (!isTextItem(item) || !item.str.trim()) continue;
    const tx = pdfjs.Util.transform(viewport.transform, item.transform) as number[];
    if (Math.abs(tx[1]) > 1e-3 || Math.abs(tx[2]) > 1e-3) { skippedRotated++; continue; }
    const fontHeight = Math.abs(tx[3]) || Math.hypot(tx[2], tx[3]);
    const style = content.styles[item.fontName];
    const ascent = style?.ascent && style.ascent > 0 ? style.ascent : 0.8;
    const descent = style?.descent && style.descent < 0 ? style.descent : -0.2;
    const baseline = tx[5];
    const x = tx[4];
    const width = item.width * viewport.scale;
    const y0 = baseline - ascent * fontHeight;
    const y1 = baseline - descent * fontHeight;
    charCount += item.str.replace(/\s/g, '').length;
    const perChar = width / Math.max(1, item.str.length);
    const re = /\S+(?: \S+)*/g; // keep single spaces inside a run; split on 2+ spaces
    let m: RegExpExecArray | null;
    while ((m = re.exec(item.str))) {
      words.push({ text: m[0], x0: x + m.index * perChar, x1: x + (m.index + m[0].length) * perChar, y0, y1, page: page.pageNumber });
    }
  }
  return {
    page: page.pageNumber,
    width: viewport.width,
    height: viewport.height,
    words,
    charCount,
    hasTextLayer: charCount >= MIN_TEXT_CHARS,
    skippedRotated,
  };
}

export async function extractPdfText(pdfjs: Pdfjs, doc: PDFDocumentProxy, signal?: AbortSignal): Promise<PdfPageWords[]> {
  const pages: PdfPageWords[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    throwIfAborted(signal);
    const page = await doc.getPage(n);
    try {
      pages.push(await extractPageWords(pdfjs, page));
    } finally {
      page.cleanup();
    }
  }
  return pages;
}

interface CanvasAndContext { canvas: unknown; context: unknown }
interface CanvasFactoryLike {
  create(width: number, height: number): CanvasAndContext;
  destroy(cc: CanvasAndContext): void;
}

export interface RenderedPage {
  /** HTMLCanvasElement in browsers, @napi-rs/canvas Canvas in Node. */
  canvas: unknown;
  widthPx: number;
  heightPx: number;
  /** Pixels per PDF point; divide OCR coordinates by this to get points. */
  scale: number;
  release(): void;
}

/** Render one page to a bounded canvas (longest side ≤ maxSidePx) for OCR. Caller must release(). */
export async function renderPageForOcr(doc: PDFDocumentProxy, pageNumber: number, maxSidePx: number, signal?: AbortSignal): Promise<RenderedPage> {
  throwIfAborted(signal);
  const page = await doc.getPage(pageNumber);
  const base = page.getViewport({ scale: 1 });
  const scale = Math.min(maxSidePx / Math.max(base.width, base.height), 300 / 72);
  const viewport = page.getViewport({ scale });
  const factory = (doc as unknown as { canvasFactory: CanvasFactoryLike }).canvasFactory;
  const cc = factory.create(Math.floor(viewport.width), Math.floor(viewport.height));
  const task = page.render({
    canvas: cc.canvas as HTMLCanvasElement,
    viewport,
    background: 'white',
  });
  const onAbort = () => task.cancel();
  signal?.addEventListener('abort', onAbort, { once: true });
  try {
    await task.promise;
  } catch (e) {
    factory.destroy(cc);
    if (signal?.aborted) throw abortErrorFrom(signal);
    throw new ExtractionError('corrupt', `Page ${pageNumber} could not be drawn for text recognition.`, { cause: e });
  } finally {
    signal?.removeEventListener('abort', onAbort);
    page.cleanup();
  }
  return {
    canvas: cc.canvas,
    widthPx: Math.floor(viewport.width),
    heightPx: Math.floor(viewport.height),
    scale,
    release: () => factory.destroy(cc),
  };
}

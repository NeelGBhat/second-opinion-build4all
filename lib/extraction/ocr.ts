/**
 * Tesseract.js OCR with self-hosted assets. One worker per extraction; terminate() frees it.
 * No CDN fetches: worker, core and language data come from /vendor (browser) or local paths (Node).
 * Language data is never cached in IndexedDB or on disk (cacheMethod 'none').
 */
import { createWorker, OEM, PSM, type Worker, type LoggerMessage } from 'tesseract.js';
import { ExtractionError, abortErrorFrom, throwIfAborted } from './errors';
import { OCR_MAX_IMAGE_WIDTH_PX } from './limits';
import type { WordBox } from './types';

export interface OcrAssets {
  /** Browser worker script URL. Omit in Node (tesseract.js uses its bundled node worker). */
  workerPath?: string;
  /** Directory with tesseract-core-*-lstm.wasm.js. Ignored in Node (resolved from node_modules). */
  corePath?: string;
  /** Directory (URL or, in Node, a filesystem path) containing eng.traineddata.gz. */
  langPath: string;
  gzip?: boolean;
}

export const BROWSER_OCR_ASSETS: OcrAssets = {
  workerPath: '/vendor/tesseract/worker.min.js',
  corePath: '/vendor/tesseract/core/',
  langPath: '/vendor/tesseract/lang/',
  gzip: true,
};

export interface OcrProgress {
  /** Tesseract status text, e.g. "loading language traineddata", "recognizing text". */
  status: string;
  /** 0..1 within the current status. */
  progress: number;
  /** Physical page being recognised, if any. */
  page?: number;
}

/** Anything tesseract.js accepts: Buffer/Uint8Array (Node), canvas, Blob/File (browser). */
export type OcrImage = Parameters<Worker['recognize']>[0] | Uint8Array;

export interface OcrPageResult {
  page: number;
  words: WordBox[];
  /** Mean word confidence 0–100 (Tesseract's own number, not an accuracy measure). */
  meanConfidence: number;
  ms: number;
}

interface TessWord { text: string; confidence: number; bbox: { x0: number; y0: number; x1: number; y1: number } }
interface TessBlock { paragraphs: { lines: { words: TessWord[] }[] }[] }

function withAbort<T>(p: Promise<T>, signal: AbortSignal | undefined, onAbort: () => void): Promise<T> {
  if (!signal) return p;
  return new Promise<T>((resolve, reject) => {
    const handler = () => { onAbort(); reject(abortErrorFrom(signal)); };
    if (signal.aborted) { handler(); return; }
    signal.addEventListener('abort', handler, { once: true });
    p.then(
      (v) => { signal.removeEventListener('abort', handler); resolve(v); },
      (e) => { signal.removeEventListener('abort', handler); reject(e); },
    );
  });
}

export class OcrSession {
  private terminated = false;
  private currentPage: number | undefined;

  private constructor(private readonly worker: Worker, private readonly progress: { fn?: (p: OcrProgress) => void }) {}

  static async create(assets: OcrAssets, opts: { onProgress?: (p: OcrProgress) => void; signal?: AbortSignal } = {}): Promise<OcrSession> {
    throwIfAborted(opts.signal);
    const progress: { fn?: (p: OcrProgress) => void; page?: number } = { fn: opts.onProgress };
    let session: OcrSession | null = null;
    const logger = (m: LoggerMessage) => progress.fn?.({ status: m.status, progress: m.progress, page: session?.currentPage });
    let worker: Worker | null = null;
    const created = createWorker('eng', OEM.LSTM_ONLY, {
      ...(assets.workerPath ? { workerPath: assets.workerPath } : {}),
      ...(assets.corePath ? { corePath: assets.corePath } : {}),
      langPath: assets.langPath,
      gzip: assets.gzip ?? true,
      cacheMethod: 'none',
      workerBlobURL: false,
      logger,
      errorHandler: () => {},
    }).then((w) => { worker = w; return w; });
    try {
      const w = await withAbort(created, opts.signal, () => { void created.then((x) => x.terminate()).catch(() => {}); });
      // Sparse-text mode: find every word regardless of block order; layout.ts rebuilds the table.
      // On the synthetic fixture it also read "G0380" where AUTO read "GO0380".
      await w.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
      session = new OcrSession(w, progress);
      return session;
    } catch (e) {
      if (e instanceof ExtractionError) throw e;
      if (worker) await (worker as Worker).terminate().catch(() => {});
      throw new ExtractionError('ocr_failed', 'The text-recognition engine could not start.', { cause: e });
    }
  }

  async recognize(image: OcrImage, page: number, signal?: AbortSignal): Promise<OcrPageResult> {
    if (this.terminated) throw new ExtractionError('ocr_failed', 'The text-recognition engine was already stopped.');
    throwIfAborted(signal);
    this.currentPage = page;
    const t0 = performance.now();
    try {
      const res = await withAbort(
        this.worker.recognize(image as Parameters<Worker['recognize']>[0], {}, { blocks: true, text: false }),
        signal,
        () => { void this.terminate(); },
      );
      const blocks = (res.data.blocks ?? []) as unknown as TessBlock[];
      const words: WordBox[] = [];
      for (const b of blocks) for (const p of b.paragraphs) for (const l of p.lines) for (const w of l.words) {
        const text = w.text.trim();
        if (!text) continue;
        words.push({ text, x0: w.bbox.x0, y0: w.bbox.y0, x1: w.bbox.x1, y1: w.bbox.y1, page, confidence: w.confidence });
      }
      const meanConfidence = words.length ? words.reduce((s, w) => s + (w.confidence ?? 0), 0) / words.length : 0;
      return { page, words, meanConfidence, ms: performance.now() - t0 };
    } catch (e) {
      if (e instanceof ExtractionError) throw e;
      throw new ExtractionError('ocr_failed', `Text recognition failed on page ${page}.`, { cause: e });
    }
  }

  /**
   * Re-read one rectangle of the same image as a single text line, digits only (quantity cell pass).
   * Coordinates are the image's pixels, as returned by recognize(). Restores the page settings after.
   */
  async recognizeRegion(image: OcrImage, rect: { x0: number; y0: number; x1: number; y1: number }, page: number, signal?: AbortSignal): Promise<WordBox[]> {
    if (this.terminated) throw new ExtractionError('ocr_failed', 'The text-recognition engine was already stopped.');
    throwIfAborted(signal);
    const left = Math.max(0, Math.floor(rect.x0)), top = Math.max(0, Math.floor(rect.y0));
    const rectangle = { left, top, width: Math.max(1, Math.ceil(rect.x1) - left), height: Math.max(1, Math.ceil(rect.y1) - top) };
    try {
      await this.worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_LINE, tessedit_char_whitelist: '0123456789.-()' });
      const res = await withAbort(
        this.worker.recognize(image as Parameters<Worker['recognize']>[0], { rectangle }, { blocks: true, text: false }),
        signal,
        () => { void this.terminate(); },
      );
      const words: WordBox[] = [];
      for (const b of (res.data.blocks ?? []) as unknown as TessBlock[]) for (const p of b.paragraphs) for (const l of p.lines) for (const w of l.words) {
        const text = w.text.trim();
        if (text) words.push({ text, x0: w.bbox.x0, y0: w.bbox.y0, x1: w.bbox.x1, y1: w.bbox.y1, page, confidence: w.confidence });
      }
      return words;
    } catch (e) {
      if (e instanceof ExtractionError) throw e;
      throw new ExtractionError('ocr_failed', `Text recognition failed on page ${page}.`, { cause: e });
    } finally {
      if (!this.terminated) await this.worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT, tessedit_char_whitelist: '' }).catch(() => {});
    }
  }

  async terminate(): Promise<void> {
    if (this.terminated) return;
    this.terminated = true;
    this.progress.fn = undefined;
    await this.worker.terminate().catch(() => {});
  }
}

/**
 * Prepare an uploaded image for OCR. In browsers the image is decoded with EXIF orientation applied
 * and scaled so its width is at most OCR_MAX_IMAGE_WIDTH_PX. In Node the bytes are passed through.
 */
export async function prepareImageForOcr(bytes: Uint8Array, type: 'image/png' | 'image/jpeg'): Promise<{ image: OcrImage; scale: number }> {
  if (typeof createImageBitmap === 'undefined') {
    const NodeBuffer = (globalThis as { Buffer?: { from(b: Uint8Array): Uint8Array } }).Buffer;
    return { image: NodeBuffer ? NodeBuffer.from(bytes) : bytes, scale: 1 };
  }
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(new Blob([bytes as BlobPart], { type }), { imageOrientation: 'from-image' });
  } catch (e) {
    throw new ExtractionError('unreadable_image', 'The image could not be decoded.', { cause: e });
  }
  const scale = Math.min(1, OCR_MAX_IMAGE_WIDTH_PX / bitmap.width);
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas: OffscreenCanvas | HTMLCanvasElement = typeof OffscreenCanvas !== 'undefined'
    ? new OffscreenCanvas(w, h)
    : Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if (!ctx) { bitmap.close(); throw new ExtractionError('unreadable_image', 'The image could not be prepared for reading.'); }
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  return { image: canvas as OcrImage, scale };
}

/** Convert a rendered PDF.js canvas into something tesseract.js accepts in this runtime. */
export function canvasToOcrImage(canvas: unknown): OcrImage {
  const c = canvas as { toBuffer?: (mime: string) => Uint8Array };
  if (typeof c.toBuffer === 'function') return c.toBuffer('image/png'); // @napi-rs/canvas (Node)
  return canvas as OcrImage; // HTMLCanvasElement / OffscreenCanvas
}

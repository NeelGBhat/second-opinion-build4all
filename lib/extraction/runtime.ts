import type { Pdfjs } from './pdf-text';
import { BROWSER_OCR_ASSETS, type OcrAssets } from './ocr';

/** Where PDF.js and Tesseract come from. Browser default below; Node: see runtime-node.ts. */
export interface ExtractionRuntime {
  loadPdfjs: () => Promise<Pdfjs>;
  pdfWorkerSrc?: string;
  pdfWasmUrl?: string;
  ocrAssets: OcrAssets;
}

export const browserRuntime: ExtractionRuntime = {
  loadPdfjs: () => import('pdfjs-dist'),
  pdfWorkerSrc: '/vendor/pdfjs/pdf.worker.min.mjs',
  pdfWasmUrl: '/vendor/pdfjs/wasm/',
  ocrAssets: BROWSER_OCR_ASSETS,
};

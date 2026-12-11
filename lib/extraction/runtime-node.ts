/**
 * Node runtime for evals/tests: PDF.js legacy build with its in-process worker, Tesseract's node
 * worker + core from node_modules, and the same eng.traineddata.gz served to browsers
 * (public/vendor/tesseract/lang/, produced by scripts/vendor/copy-vendor.mjs).
 */
import path from 'node:path';
import type { Pdfjs } from './pdf-text';
import type { ExtractionRuntime } from './runtime';

export function nodeRuntime(projectRoot: string = process.cwd()): ExtractionRuntime {
  return {
    loadPdfjs: async () => (await import('pdfjs-dist/legacy/build/pdf.mjs')) as unknown as Pdfjs,
    ocrAssets: { langPath: path.join(projectRoot, 'public', 'vendor', 'tesseract', 'lang'), gzip: true },
  };
}

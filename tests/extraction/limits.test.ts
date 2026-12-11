import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ExtractionError } from '../../lib/extraction/errors';
import { MAX_BYTES, MAX_PAGES, assertPageCount, readImageSize, sniffType, validateUpload } from '../../lib/extraction/limits';
import { openPdf, type Pdfjs } from '../../lib/extraction/pdf-text';

const FIXTURE = path.join(process.cwd(), 'data', 'samples', '_fixture-render');

function pngHeader(width: number, height: number): Uint8Array {
  const b = new Uint8Array(33);
  b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  const dv = new DataView(b.buffer);
  dv.setUint32(16, width);
  dv.setUint32(20, height);
  return b;
}

function jpegHeader(width: number, height: number): Uint8Array {
  // SOI, APP0 (len 16), SOF0 (len 17)
  const app0 = [0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00];
  const sof = [0xff, 0xc0, 0x00, 0x11, 0x08, height >> 8, height & 255, width >> 8, width & 255, 0x03, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1];
  return new Uint8Array([0xff, 0xd8, ...app0, ...sof]);
}

const codeOf = (fn: () => unknown) => {
  try { fn(); } catch (e) { return (e as ExtractionError).code; }
  return 'no error';
};

describe('limits', () => {
  it('sniffs types from content, not names', () => {
    expect(sniffType(new TextEncoder().encode('%PDF-1.7\n'))).toBe('application/pdf');
    expect(sniffType(pngHeader(1, 1))).toBe('image/png');
    expect(sniffType(jpegHeader(1, 1))).toBe('image/jpeg');
    expect(sniffType(new TextEncoder().encode('<html>'))).toBeNull();
  });

  it('reads PNG and JPEG dimensions from headers', () => {
    expect(readImageSize(new Uint8Array(readFileSync(path.join(FIXTURE, 'bill.png'))), 'image/png')).toEqual({ width: 1700, height: expect.any(Number) });
    expect(readImageSize(jpegHeader(4032, 3024), 'image/jpeg')).toEqual({ width: 4032, height: 3024 });
  });

  it('returns typed errors', () => {
    expect(codeOf(() => validateUpload(new Uint8Array(0)))).toBe('empty_file');
    expect(codeOf(() => validateUpload(new Uint8Array(MAX_BYTES + 1)))).toBe('too_large');
    expect(codeOf(() => validateUpload(new TextEncoder().encode('GIF89a....')))).toBe('unsupported_type');
    expect(codeOf(() => validateUpload(pngHeader(10, 10), 'application/pdf'))).toBe('type_mismatch');
    expect(codeOf(() => validateUpload(pngHeader(6000, 5000)))).toBe('too_many_pixels');
    expect(codeOf(() => assertPageCount(MAX_PAGES + 1))).toBe('too_many_pages');
    expect(validateUpload(jpegHeader(2000, 1500), 'image/jpg')).toEqual({ type: 'image/jpeg', dimensions: { width: 2000, height: 1500 } });
  });
});

describe('openPdf error mapping', () => {
  const fakePdfjs = (err: unknown) => ({
    GlobalWorkerOptions: {},
    getDocument: () => ({ promise: Promise.reject(err), destroy: async () => {} }),
  }) as unknown as Pdfjs;

  it('maps PasswordException → encrypted', async () => {
    await expect(openPdf(fakePdfjs(Object.assign(new Error('pw'), { name: 'PasswordException' })), new Uint8Array(8))).rejects.toMatchObject({ code: 'encrypted' });
  });

  it('maps other failures → corrupt', async () => {
    await expect(openPdf(fakePdfjs(Object.assign(new Error('bad'), { name: 'InvalidPDFException' })), new Uint8Array(8))).rejects.toMatchObject({ code: 'corrupt' });
  });

  it('a truncated real PDF is reported as corrupt by PDF.js itself', async () => {
    const pdfjs = (await import('pdfjs-dist/legacy/build/pdf.mjs')) as unknown as Pdfjs;
    const bytes = new TextEncoder().encode('%PDF-1.7\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF');
    await expect(openPdf(pdfjs, bytes)).rejects.toMatchObject({ code: 'corrupt' });
  });
});

import { ExtractionError } from './errors';

/**
 * Upload limits, shown to the person before the file picker. Everything runs in the browser,
 * so these bound memory and time on modest phones as much as they bound abuse.
 */
export const ACCEPTED_TYPES = ['application/pdf', 'image/png', 'image/jpeg'] as const;
export type AcceptedType = (typeof ACCEPTED_TYPES)[number];

/** `accept` attribute value for <input type="file">. */
export const ACCEPT_ATTRIBUTE = '.pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg';

export const MAX_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_PAGES = 6;
export const MAX_PIXELS = 25_000_000; // 25 megapixels per image
export const TIMEOUT_MS = 90_000; // whole extraction, including OCR
/** Scanned PDF pages are rendered for OCR with this longest side (px). */
export const OCR_MAX_SIDE_PX = 2000;
/** Photos/screenshots wider than this are scaled down before OCR (browser only). */
export const OCR_MAX_IMAGE_WIDTH_PX = 2000;

export const LIMITS = {
  acceptedTypes: ACCEPTED_TYPES,
  maxBytes: MAX_BYTES,
  maxPages: MAX_PAGES,
  maxPixels: MAX_PIXELS,
  timeoutMs: TIMEOUT_MS,
} as const;

/** Identify the real file type from magic bytes; the declared MIME type is not trusted. */
export function sniffType(bytes: Uint8Array): AcceptedType | null {
  if (bytes.length >= 5 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46 && bytes[4] === 0x2d) {
    return 'application/pdf'; // %PDF-
  }
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47
    && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) {
    return 'image/png';
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  return null;
}

/** Read PNG/JPEG pixel dimensions from the header without decoding. Null if not found. */
export function readImageSize(bytes: Uint8Array, type: AcceptedType): { width: number; height: number } | null {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (type === 'image/png') {
    if (bytes.length < 24) return null;
    return { width: dv.getUint32(16), height: dv.getUint32(20) };
  }
  if (type === 'image/jpeg') {
    let i = 2;
    while (i + 9 < bytes.length) {
      if (bytes[i] !== 0xff) { i += 1; continue; }
      const marker = bytes[i + 1];
      if (marker === 0xff) { i += 1; continue; }
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { i += 2; continue; }
      const len = dv.getUint16(i + 2);
      const isSof = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
      if (isSof) return { height: dv.getUint16(i + 5), width: dv.getUint16(i + 7) };
      if (marker === 0xd9 || marker === 0xda) return null;
      i += 2 + len;
    }
  }
  return null;
}

export interface ValidatedUpload {
  type: AcceptedType;
  /** Present for images. */
  dimensions?: { width: number; height: number };
}

/**
 * Validate size, type (by content) and, for images, pixel count.
 * Page count is checked after the PDF opens (see pdf-text.ts).
 * Throws ExtractionError with a stable code.
 */
export function validateUpload(bytes: Uint8Array, declaredType?: string | null): ValidatedUpload {
  if (bytes.byteLength === 0) throw new ExtractionError('empty_file', 'The file is empty.');
  if (bytes.byteLength > MAX_BYTES) {
    throw new ExtractionError('too_large', `The file is larger than ${MAX_BYTES / 1024 / 1024} MB.`, { limit: MAX_BYTES, actual: bytes.byteLength });
  }
  const type = sniffType(bytes);
  if (!type) throw new ExtractionError('unsupported_type', 'Only PDF, PNG and JPEG files can be read.');
  const declared = declaredType?.toLowerCase().trim();
  if (declared && declared !== 'application/octet-stream' && declared !== type && !(declared === 'image/jpg' && type === 'image/jpeg')) {
    throw new ExtractionError('type_mismatch', `The file says it is ${declared} but its contents are ${type}.`);
  }
  if (type === 'application/pdf') return { type };
  const dimensions = readImageSize(bytes, type);
  if (!dimensions || dimensions.width === 0 || dimensions.height === 0) {
    throw new ExtractionError('unreadable_image', 'The image header could not be read.');
  }
  const pixels = dimensions.width * dimensions.height;
  if (pixels > MAX_PIXELS) {
    throw new ExtractionError('too_many_pixels', `The image is larger than ${MAX_PIXELS / 1_000_000} megapixels.`, { limit: MAX_PIXELS, actual: pixels });
  }
  return { type, dimensions };
}

export function assertPageCount(pages: number): void {
  if (pages > MAX_PAGES) {
    throw new ExtractionError('too_many_pages', `The document has ${pages} pages; at most ${MAX_PAGES} can be read.`, { limit: MAX_PAGES, actual: pages });
  }
}

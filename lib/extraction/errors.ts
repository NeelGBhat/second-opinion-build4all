/** Typed extraction failures. `code` is stable for i18n; `message` is an English default. */
export type ExtractionErrorCode =
  | 'empty_file'
  | 'unsupported_type'
  | 'type_mismatch'
  | 'too_large'
  | 'too_many_pages'
  | 'too_many_pixels'
  | 'unreadable_image'
  | 'encrypted'
  | 'corrupt'
  | 'aborted'
  | 'timeout'
  | 'ocr_failed';

export class ExtractionError extends Error {
  readonly code: ExtractionErrorCode;
  readonly limit?: number;
  readonly actual?: number;

  constructor(code: ExtractionErrorCode, message: string, opts: { limit?: number; actual?: number; cause?: unknown } = {}) {
    super(message, opts.cause === undefined ? undefined : { cause: opts.cause });
    this.name = 'ExtractionError';
    this.code = code;
    this.limit = opts.limit;
    this.actual = opts.actual;
  }
}

export function isExtractionError(e: unknown): e is ExtractionError {
  return e instanceof ExtractionError;
}

/** Throw the right typed error if the signal is aborted (timeout vs user cancel). */
export function throwIfAborted(signal: AbortSignal | undefined): void {
  if (!signal?.aborted) return;
  throw abortErrorFrom(signal);
}

export function abortErrorFrom(signal: AbortSignal): ExtractionError {
  const reason: unknown = signal.reason;
  if (reason instanceof ExtractionError) return reason;
  const isTimeout = reason instanceof Error && reason.name === 'TimeoutError';
  return isTimeout
    ? new ExtractionError('timeout', 'Reading the document took too long and was stopped.')
    : new ExtractionError('aborted', 'Reading the document was cancelled.');
}

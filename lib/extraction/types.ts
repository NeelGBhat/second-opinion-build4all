/**
 * Shared extraction types. Pure data; no runtime dependencies.
 *
 * Coordinates: top-left origin, y grows downward. PDF text is in PDF points (scale 1);
 * OCR words are in the OCR image's pixels (PDF pages rendered for OCR are scaled back to points).
 * Layout code only uses ratios relative to the median word height, so units never matter.
 */

export interface WordBox {
  /** Text as read. May contain single spaces when it came from one PDF text run. */
  text: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** 1-based physical page (an image is always page 1). */
  page: number;
  /** OCR word confidence 0–100; absent for PDF text. */
  confidence?: number;
}

export const COLUMN_KEYS = ['date', 'rev', 'code', 'mod', 'description', 'qty', 'unit_price', 'amount'] as const;
export type ColumnKey = (typeof COLUMN_KEYS)[number];

export const TOTALS_KEYS = ['total_charges', 'adjustments', 'payments', 'balance_due'] as const;
export type TotalsKey = (typeof TOTALS_KEYS)[number];

export type ExtractionSource = 'pdf_text' | 'ocr';

export type WarningCode =
  | 'no_header'
  | 'ambiguous_column'
  | 'multiple_fragments'
  | 'unparsed_date'
  | 'unparsed_quantity'
  | 'unparsed_money'
  | 'sub_cent_price'
  | 'missing_description'
  | 'totals_value_missing'
  | 'no_text_layer'
  | 'ocr_page_limit'
  | 'low_ocr_confidence';

export interface ExtractionWarning {
  code: WarningCode;
  message: string;
  page?: number;
  row?: number;
  column?: ColumnKey | TotalsKey;
  /** The printed text involved (inert data, never interpreted). */
  text?: string;
}

export type Cells = Record<ColumnKey, string | null>;

export interface ExtractedRow {
  /** Logical page (from a "Page X of N" marker when present, else physical page). */
  page: number;
  /** 1-based row index within the logical page. */
  row: number;
  physicalPage: number;
  cells: Cells;
  /** Columns left null because a word straddled a column boundary. */
  ambiguous: ColumnKey[];
}

export interface ExtractedTable {
  headerFound: boolean;
  /** Columns present in the detected header, left to right. */
  columns: ColumnKey[];
  hasModifierColumn: boolean;
  rows: ExtractedRow[];
  /** Printed totals strings, verbatim; null when the label was not found. */
  totals: Record<TotalsKey, string | null>;
  warnings: ExtractionWarning[];
}

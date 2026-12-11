/**
 * Pure table reconstruction from positioned words (PDF.js text runs or Tesseract words).
 *
 * All document text is inert data: it is matched against a fixed vocabulary of column and
 * totals labels and otherwise copied verbatim. Nothing in the document can change behaviour.
 * Missing cells stay null; nothing (codes especially) is ever inferred.
 */
import {
  COLUMN_KEYS,
  TOTALS_KEYS,
  type Cells,
  type ColumnKey,
  type ExtractedRow,
  type ExtractedTable,
  type ExtractionWarning,
  type TotalsKey,
  type WordBox,
} from './types';

export interface TextLine {
  page: number;
  words: WordBox[];
  y0: number;
  y1: number;
  cy: number;
  /** Median word height on the page (the unit for every tolerance). */
  unit: number;
  text: string;
}

export interface HeaderColumn {
  key: ColumnKey;
  x0: number;
  x1: number;
  align: 'left' | 'right';
}

const RIGHT_ALIGNED: ReadonlySet<ColumnKey> = new Set(['qty', 'unit_price', 'amount']);

/* ------------------------------------------------------------------ geometry */

const cy = (w: { y0: number; y1: number }) => (w.y0 + w.y1) / 2;

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** Group words into lines per page by vertical centre, tolerance half the median word height. */
export function groupLines(words: WordBox[]): TextLine[] {
  const byPage = new Map<number, WordBox[]>();
  for (const w of words) {
    if (!w.text.trim()) continue;
    const list = byPage.get(w.page) ?? [];
    list.push(w);
    byPage.set(w.page, list);
  }
  const lines: TextLine[] = [];
  for (const page of [...byPage.keys()].sort((a, b) => a - b)) {
    const pageWords = byPage.get(page)!;
    const unit = median(pageWords.map((w) => w.y1 - w.y0).filter((h) => h > 0)) || 1;
    const sorted = [...pageWords].sort((a, b) => cy(a) - cy(b) || a.x0 - b.x0);
    const pageLines: { words: WordBox[]; sumCy: number }[] = [];
    for (const w of sorted) {
      const last = pageLines[pageLines.length - 1];
      const tol = 0.5 * Math.max(unit, Math.min(w.y1 - w.y0, 2 * unit));
      if (last && Math.abs(cy(w) - last.sumCy / last.words.length) <= tol) {
        last.words.push(w);
        last.sumCy += cy(w);
      } else {
        pageLines.push({ words: [w], sumCy: cy(w) });
      }
    }
    for (const l of pageLines) {
      const ws = l.words.sort((a, b) => a.x0 - b.x0);
      lines.push({
        page,
        words: ws,
        y0: Math.min(...ws.map((w) => w.y0)),
        y1: Math.max(...ws.map((w) => w.y1)),
        cy: l.sumCy / ws.length,
        unit,
        text: ws.map((w) => w.text.trim()).join(' '),
      });
    }
  }
  return lines;
}

/* ------------------------------------------------------------------ header */

function norm(token: string): string {
  return token.toUpperCase().replace(/[^A-Z0-9/]/g, '');
}

const CODE_TOKENS = new Set(['CODE', 'HCPCS', 'CPT', 'HCPCS/CPT', 'CPT/HCPCS', 'HCPCSCPT', 'CPTHCPCS', 'PROCCODE']);

/**
 * Recognise a table header line and return its columns with x-extents, or null.
 * Accepts case variants, "UNIT PRICE" as one or two words, QTY/QUANTITY/UNITS, REV/REV CODE.
 */
export function matchHeader(line: TextLine): HeaderColumn[] | null {
  // Expand runs containing spaces into word tokens with proportional x positions.
  const toks = line.words.flatMap(splitBySpaces).map((w) => ({ w, t: norm(w.text) })).filter((t) => t.t !== '');
  const cols: HeaderColumn[] = [];
  let unknown = 0;
  const push = (key: ColumnKey, from: number, to: number) => {
    cols.push({ key, x0: toks[from].w.x0, x1: toks[to].w.x1, align: RIGHT_ALIGNED.has(key) ? 'right' : 'left' });
  };
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i].t;
    const next = toks[i + 1]?.t;
    if (t === 'DATE' || t === 'DOS' || t === 'SERVICEDATE') { push('date', i, i); continue; }
    if ((t === 'SERVICE' || t === 'SVC') && next === 'DATE') { push('date', i, i + 1); i++; continue; }
    if (t === 'REV' || t === 'REVENUE' || t === 'REVCODE' || t === 'REVCD') {
      const laterCode = toks.slice(i + 2).some((x) => CODE_TOKENS.has(x.t));
      if ((next === 'CODE' && laterCode) || next === 'CD') { push('rev', i, i + 1); i++; } else push('rev', i, i);
      continue;
    }
    if (CODE_TOKENS.has(t)) { push('code', i, i); continue; }
    if (t === 'MOD' || t === 'MODS' || t === 'MODIFIER' || t === 'MODIFIERS') { push('mod', i, i); continue; }
    if (t === 'DESCRIPTION' || t === 'DESC') { push('description', i, i); continue; }
    if (t === 'SERVICE' && next === 'DESCRIPTION') { push('description', i, i + 1); i++; continue; }
    if (t === 'UNIT' && (next === 'PRICE' || next === 'COST' || next === 'CHARGE' || next === 'RATE')) { push('unit_price', i, i + 1); i++; continue; }
    if (t === 'UNITPRICE' || t === 'PRICE' || t === 'RATE') { push('unit_price', i, i); continue; }
    if (t === 'QTY' || t === 'QUANTITY' || t === 'UNITS' || t === 'OTY' || t === 'QIY') { push('qty', i, i); continue; }
    if (t === 'AMOUNT' || t === 'CHARGES' || t === 'AMT') { push('amount', i, i); continue; }
    unknown++;
  }
  const keys = new Set(cols.map((c) => c.key));
  const valid = keys.size === cols.length && keys.size >= 4 && keys.has('code') && keys.has('description') && keys.has('amount') && unknown <= 1;
  if (!valid) return null;
  // Columns must be left-to-right without overlap.
  for (let i = 1; i < cols.length; i++) if (cols[i].x0 < cols[i - 1].x1) return null;
  return cols;
}

/** Split a box whose text contains spaces into word boxes, x proportional to character count. */
export function splitBySpaces(w: WordBox): WordBox[] {
  const text = w.text.trim();
  if (!/\s/.test(text)) return [{ ...w, text }];
  const parts: WordBox[] = [];
  const chars = w.text.length || 1;
  const perChar = (w.x1 - w.x0) / chars;
  const re = /\S+/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(w.text))) {
    parts.push({ ...w, text: m[0], x0: w.x0 + m.index * perChar, x1: w.x0 + (m.index + m[0].length) * perChar });
  }
  return parts;
}

/* ------------------------------------------------------------------ totals & markers */

const TOTALS_LABELS: Record<TotalsKey, RegExp> = {
  total_charges: /^(TOTAL CHARGES|TOTAL CHARGE|CHARGES TOTAL)$/,
  adjustments: /^(TOTAL )?(ADJUSTMENTS?|DISCOUNTS?)$/,
  payments: /^(TOTAL )?PAYMENTS?( RECEIVED)?$/,
  balance_due: /^(BALANCE DUE|AMOUNT DUE|PATIENT BALANCE|AMOUNT YOU OWE|BALANCE)$/,
};

export const MONEY_TOKEN = /^\(?[-−]?\$?\s?\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?\)?(?:\s?CR|-)?$|^\(?[-−]?\$?\d+(?:\.\d{1,2})?\)?(?:\s?CR|-)?$/i;

/** If the whole line is "<totals label> <money>", return the key and printed value. */
export function matchTotalsLine(line: TextLine): { key: TotalsKey; value: string | null } | null {
  const tokens = line.words.flatMap(splitBySpaces).map((w) => w.text.trim()).filter(Boolean);
  let valueIdx = tokens.length;
  while (valueIdx > 0 && MONEY_TOKEN.test(tokens[valueIdx - 1])) valueIdx--;
  const label = tokens.slice(0, valueIdx).join(' ').toUpperCase().replace(/[:.]+$/, '').replace(/\s+/g, ' ').trim();
  for (const key of TOTALS_KEYS) {
    if (TOTALS_LABELS[key].test(label)) {
      const valueTokens = tokens.slice(valueIdx);
      return { key, value: valueTokens.length ? valueTokens[valueTokens.length - 1] : null };
    }
  }
  return null;
}

export function matchPageMarker(line: TextLine): { page: number; of: number } | null {
  const m = /\bPAGE\s+(\d{1,2})\s+OF\s+(\d{1,2})\b/i.exec(line.text);
  if (!m) return null;
  const page = Number(m[1]);
  const of = Number(m[2]);
  return page >= 1 && page <= of ? { page, of } : null;
}

/* ------------------------------------------------------------------ cell assignment */

export interface RowAssignment {
  cells: Cells;
  ambiguous: ColumnKey[];
  fragments: Partial<Record<ColumnKey, number>>;
  /** Words outside the table's horizontal extent (e.g. margin text); ignored. */
  outside: number;
  /** Lowest OCR word confidence per filled column (absent for PDF text). */
  minConfidence: Partial<Record<ColumnKey, number>>;
}

function emptyCells(): Cells {
  return Object.fromEntries(COLUMN_KEYS.map((k) => [k, null])) as Cells;
}

function overlaps(a0: number, a1: number, b0: number, b1: number): boolean {
  return Math.min(a1, b1) - Math.max(a0, b0) > 0;
}

/**
 * Column for a box that touches no header span: a right-aligned column whose right edge it shares
 * (within one unit); otherwise the nearest left-aligned column starting at or before it (text
 * flowing on from that column); otherwise the nearest anchor.
 */
function columnForUnhit(box: { x0: number; x1: number }, cols: HeaderColumn[], unit: number): HeaderColumn {
  const rightEdge = cols.filter((c) => c.align === 'right' && Math.abs(box.x1 - c.x1) <= unit);
  if (rightEdge.length) return rightEdge.sort((a, b) => Math.abs(box.x1 - a.x1) - Math.abs(box.x1 - b.x1))[0];
  const flowing = cols.filter((c) => c.align === 'left' && c.x0 <= box.x0);
  if (flowing.length) {
    const nearestLeft = flowing[flowing.length - 1];
    // Only if no column starts between that column and the box.
    const between = cols.some((c) => c.x0 > nearestLeft.x0 && c.x1 < box.x0);
    if (!between) return nearestLeft;
  }
  let best = cols[0];
  let bestD = Infinity;
  for (const c of cols) {
    const d = c.align === 'right' ? Math.abs(box.x1 - c.x1) : Math.abs(box.x0 - c.x0);
    if (d < bestD) { bestD = d; best = c; }
  }
  return best;
}

/**
 * Assign a line's words to header columns.
 * 1. Words are joined into phrases where the horizontal gap is small (< 1 unit).
 * 2. A phrase that touches exactly one column's header span goes there; touching none → the
 *    column chosen by columnForUnhit; touching several → resolved word by word.
 * 3. A single word that touches two column spans is ambiguous: those cells stay null.
 */
export function assignRow(words: WordBox[], cols: HeaderColumn[], unit: number): RowAssignment {
  const tolA = 0.15 * unit;
  const left = cols[0].x0 - 2 * unit;
  const right = cols[cols.length - 1].x1 + 2 * unit;
  const inside = words.filter((w) => w.x1 > left && w.x0 < right).sort((a, b) => a.x0 - b.x0);
  const outside = words.length - inside.length;

  const phrases: WordBox[][] = [];
  for (const w of inside) {
    const last = phrases[phrases.length - 1];
    if (last && w.x0 - last[last.length - 1].x1 < unit) last.push(w);
    else phrases.push([w]);
  }

  const hitsOf = (x0: number, x1: number) => cols.filter((c) => overlaps(x0, x1, c.x0 - tolA, c.x1 + tolA));
  const parts: Record<string, { x0: number; text: string }[]> = {};
  const ambiguous = new Set<ColumnKey>();
  const minConfidence: Partial<Record<ColumnKey, number>> = {};
  const add = (key: ColumnKey, x0: number, text: string, boxes: WordBox[]) => {
    (parts[key] ??= []).push({ x0, text });
    for (const b of boxes) if (b.confidence !== undefined) minConfidence[key] = Math.min(minConfidence[key] ?? 100, b.confidence);
  };

  for (const ph of phrases) {
    const x0 = ph[0].x0;
    const x1 = Math.max(...ph.map((w) => w.x1));
    const hits = hitsOf(x0, x1);
    if (hits.length <= 1) {
      const col = hits[0] ?? columnForUnhit({ x0, x1 }, cols, unit);
      add(col.key, x0, ph.map((w) => w.text.trim()).join(' '), ph);
      continue;
    }
    for (const w of ph.flatMap(splitBySpaces)) {
      const wh = hitsOf(w.x0, w.x1);
      if (wh.length >= 2) { for (const c of wh) ambiguous.add(c.key); continue; }
      const col = wh[0] ?? columnForUnhit(w, cols, unit);
      add(col.key, w.x0, w.text, [w]);
    }
  }

  const cells = emptyCells();
  const fragments: Partial<Record<ColumnKey, number>> = {};
  for (const c of cols) {
    const p = parts[c.key];
    if (!p || ambiguous.has(c.key)) continue;
    // Merge adjacent pieces of one phrase that were resolved word-by-word back into one fragment count.
    p.sort((a, b) => a.x0 - b.x0);
    cells[c.key] = p.map((x) => x.text).join(' ').replace(/\s+/g, ' ').trim() || null;
    if (p.length > 1) fragments[c.key] = p.length;
  }
    for (const k of Object.keys(minConfidence) as ColumnKey[]) if (cells[k] === null) delete minConfidence[k];
  return { cells, ambiguous: [...ambiguous], fragments, outside, minConfidence };
}

/* ------------------------------------------------------------------ table */

/** OCR word confidence below which a cell is flagged for checking. */
export const LOW_CONFIDENCE = 70;
const DATE_LIKE = /^\d{1,2}[/-]\d{1,2}[/-]\d{2,4}$/;
const NUMERIC_COLS: ColumnKey[] = ['qty', 'unit_price', 'amount', 'date', 'rev', 'code'];

/**
 * Build the item table from word boxes. Rows start after a header line and continue until the
 * totals block or a line that is neither a row nor a description continuation. A new header
 * (e.g. on the next page) restarts the table with fresh column positions.
 */
export function extractTable(words: WordBox[]): ExtractedTable {
  const lines = groupLines(words);
  const warnings: ExtractionWarning[] = [];
  const rows: ExtractedRow[] = [];
  const totals = Object.fromEntries(TOTALS_KEYS.map((k) => [k, null])) as Record<TotalsKey, string | null>;
  const pagesWithHeader = new Set(lines.filter((l) => matchHeader(l)).map((l) => l.page));
  let columns: HeaderColumn[] | null = null;
  let firstColumns: HeaderColumn[] | null = null;
  let hasMod = false;
  /** before: skip lines until a header; rows: collecting; ended: table over until the next header. */
  let state: 'before' | 'rows' | 'ended' = 'before';
  let totalsSeen = false;
  let physicalPage = 0;
  let logicalPage = 0;
  let pageOffset = 0;
  let lastRow: ExtractedRow | null = null;
  const rowCount = new Map<number, number>();

  for (const line of lines) {
    if (line.page !== physicalPage) {
      physicalPage = line.page;
      logicalPage = line.page + pageOffset;
      lastRow = null;
      // A page without its own header continues the previous table with the same column positions.
      state = !totalsSeen && columns && !pagesWithHeader.has(line.page) ? 'rows' : 'before';
    }
    const marker = matchPageMarker(line);
    if (marker) {
      if (marker.page !== logicalPage) { pageOffset = marker.page - physicalPage; logicalPage = marker.page; lastRow = null; }
      continue;
    }
    const header = matchHeader(line);
    if (header) {
      columns = header;
      firstColumns ??= header;
      if (header.some((c) => c.key === 'mod')) hasMod = true;
      state = 'rows';
      lastRow = null;
      continue;
    }
    if (!columns) continue; // prose before any table header is ignored
    const tot = matchTotalsLine(line);
    if (tot) {
      if (totals[tot.key] === null) totals[tot.key] = tot.value;
      if (tot.value === null) warnings.push({ code: 'totals_value_missing', message: `No amount found next to the ${tot.key} label.`, page: logicalPage, column: tot.key });
      state = 'ended';
      totalsSeen = true;
      continue;
    }
    if (state !== 'rows') continue;
    const a = assignRow(line.words, columns, line.unit);
    const filled = COLUMN_KEYS.filter((k) => a.cells[k] !== null);
    const amountish = (a.cells.amount !== null && MONEY_TOKEN.test(a.cells.amount)) || a.ambiguous.includes('amount');
    const dated = a.cells.date !== null && DATE_LIKE.test(a.cells.date);
    // Prose that starts at the left margin lands in the DATE column; a real row's date cell is
    // empty or date-ish (digits, short) even when OCR garbles it.
    const dateCellOk = a.cells.date === null || (/\d/.test(a.cells.date) && a.cells.date.length <= 12);
    const isRow = dateCellOk && (amountish || dated) && filled.length + a.ambiguous.length >= 2;
    if (isRow) {
      const n = (rowCount.get(logicalPage) ?? 0) + 1;
      rowCount.set(logicalPage, n);
      const row: ExtractedRow = { page: logicalPage, row: n, physicalPage, cells: a.cells, ambiguous: a.ambiguous };
      rows.push(row);
      lastRow = row;
      for (const k of a.ambiguous) {
        warnings.push({
          code: 'ambiguous_column',
          message: `Text on page ${logicalPage}, row ${n} crosses a column boundary; the ${k} cell was left empty to check by hand.`,
          page: logicalPage, row: n, column: k, text: line.text,
        });
      }
      for (const [k, conf] of Object.entries(a.minConfidence) as [ColumnKey, number][]) {
        if (conf < LOW_CONFIDENCE) {
          warnings.push({ code: 'low_ocr_confidence', message: `Text recognition was unsure about the ${k} on page ${logicalPage}, row ${n}; compare it with the paper bill.`, page: logicalPage, row: n, column: k, text: a.cells[k] ?? undefined });
        }
      }
      for (const [k, count] of Object.entries(a.fragments) as [ColumnKey, number][]) {
        if (NUMERIC_COLS.includes(k)) {
          warnings.push({ code: 'multiple_fragments', message: `The ${k} cell on page ${logicalPage}, row ${n} has ${count} separate pieces of text.`, page: logicalPage, row: n, column: k, text: a.cells[k] ?? undefined });
        }
      }
      continue;
    }
    const onlyDescription = filled.length === 1 && filled[0] === 'description' && a.ambiguous.length === 0;
    if (onlyDescription && lastRow) {
      lastRow.cells.description = [lastRow.cells.description, a.cells.description].filter(Boolean).join(' ');
      continue;
    }
    // Any other line after rows have started ends the table on this page (footers, notes).
    if (lastRow) { state = 'ended'; lastRow = null; }
  }

  if (!firstColumns) {
    warnings.push({ code: 'no_header', message: 'No item table header (DATE, CODE, DESCRIPTION, AMOUNT…) was found. Enter the lines by hand or try a clearer copy.' });
  }
  return {
    headerFound: firstColumns !== null,
    columns: (firstColumns ?? []).map((c) => c.key),
    hasModifierColumn: hasMod,
    rows,
    totals,
    warnings,
  };
}

/* ------------------------------------------------------------ quantity second pass */

/** A rectangle on one page, in the same coordinates as the words it was derived from. */
export interface Strip { page: number; x0: number; y0: number; x1: number; y1: number }

/** A short number as printed in a quantity cell: 1, 10, 2.5, -1, (1). */
const QTY_TOKEN = /^[-(]?\d{1,4}(?:\.\d{1,4})?\)?$/;

/**
 * Where the QTY column sits on each page that has a table header: from just under the header to
 * just above the totals block, between the neighbouring columns. Sparse-text OCR tends to drop a
 * lone digit in a narrow column; the caller re-reads only this band (digits only) and merges it.
 */
export function quantityStrips(words: WordBox[]): Strip[] {
  const lines = groupLines(words);
  const strips: Strip[] = [];
  for (const page of new Set(lines.map((l) => l.page))) {
    const pl = lines.filter((l) => l.page === page);
    const hi = pl.findIndex((l) => matchHeader(l));
    if (hi < 0) continue;
    const cols = matchHeader(pl[hi]) as HeaderColumn[];
    const qi = cols.findIndex((c) => c.key === 'qty');
    if (qi < 0) continue;
    const q = cols[qi], prev = cols[qi - 1], next = cols[qi + 1];
    const unit = pl[hi].unit;
    const end = pl.slice(hi + 1).find((l) => matchTotalsLine(l));
    const x0 = Math.max(q.x0 - 1.5 * unit, prev ? prev.x1 + 0.5 * unit : -Infinity);
    const x1 = Math.min(q.x1 + 0.5 * unit, next ? next.x0 - 0.1 * unit : Infinity);
    const y0 = pl[hi].y1 + 0.1 * unit;
    const y1 = end ? end.y0 - 0.1 * unit : Math.max(...pl.map((l) => l.y1)) + unit;
    if (x1 > x0 && y1 > y0) strips.push({ page, x0, y0, x1, y1 });
  }
  return strips;
}

/**
 * Add second-pass words to the first pass: only number-shaped tokens whose centre lies in a strip,
 * and only where the first pass read nothing. A first-pass word is never replaced.
 */
export function mergeWords(base: WordBox[], extra: WordBox[], strips: Strip[]): WordBox[] {
  const intersects = (a: WordBox, b: WordBox) => a.page === b.page && a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
  const added = extra.filter((w) => {
    const text = w.text.trim();
    if (!QTY_TOKEN.test(text)) return false;
    const cx = (w.x0 + w.x1) / 2, cyw = (w.y0 + w.y1) / 2;
    if (!strips.some((s) => s.page === w.page && cx >= s.x0 && cx <= s.x1 && cyw >= s.y0 && cyw <= s.y1)) return false;
    return !base.some((b) => intersects(b, w));
  });
  return [...base, ...added.map((w) => ({ ...w, text: w.text.trim() }))];
}

/** Most quantity cells re-read per page (each is one small OCR call). */
export const MAX_QTY_REREADS_PER_PAGE = 60;

/**
 * One rectangle per table row whose QTY cell the first pass left empty: the QTY band's x-range,
 * that row's height plus half a word height above and below. A row is a line inside the band's
 * y-range with a word to the right of the band (unit price or amount), and not a totals line.
 */
export function quantityCells(words: WordBox[]): Strip[] {
  const lines = groupLines(words);
  const cells: Strip[] = [];
  for (const s of quantityStrips(words)) {
    let n = 0;
    for (const l of lines) {
      if (l.page !== s.page || l.cy <= s.y0 || l.cy >= s.y1 || matchTotalsLine(l)) continue;
      if (!l.words.some((w) => w.x0 >= s.x1)) continue;
      if (l.words.some((w) => w.x0 < s.x1 && w.x1 > s.x0)) continue;
      if (n++ >= MAX_QTY_REREADS_PER_PAGE) break;
      const pad = 0.5 * l.unit;
      cells.push({ page: s.page, x0: s.x0, x1: s.x1, y0: l.y0 - pad, y1: l.y1 + pad });
    }
  }
  return cells;
}

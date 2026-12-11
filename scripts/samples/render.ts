/**
 * Render a synthetic itemized statement from data/samples/<id>/spec.json into
 *   bill.html, bill.pdf (text-native), bill.png (~1700 px wide, all pages, for fresh OCR),
 *   bill-scan.pdf (image-only, no text layer: exercises the scanned-PDF OCR path),
 *   preview.png (page 1, readable size), render-meta.json (spec hash → staleness check).
 *
 * Usage: node --import tsx scripts/samples/render.ts <id> | --all
 * Needs Playwright's Chromium (pnpm exec playwright install chromium).
 *
 * Printed strings come from the spec verbatim. Deliberate arithmetic mistakes are kept.
 */
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium, type Browser } from '@playwright/test';
import { SAMPLES_DIR, loadSpec, paginate, type SampleRow, type SampleSpec } from './spec';

export const WATERMARK_EN = 'SYNTHETIC EXAMPLE — NOT ISSUED BY HOSPITAL';
export const WATERMARK_ES = 'EJEMPLO SINTÉTICO — NO EMITIDO POR EL HOSPITAL';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const DATE_RE = /^\d{2}\/\d{2}\/\d{4}$/;
const MONEY_RE = /^-?\d{1,3}(,\d{3})*\.\d{2}$/;

/** Formatting lint only (never changes values): reports strings that do not look like the house style. */
export function lintSpec(spec: SampleSpec): string[] {
  const issues: string[] = [];
  spec.rows.forEach((r, i) => {
    if (!DATE_RE.test(r.date)) issues.push(`row ${i + 1}: date "${r.date}" is not MM/DD/YYYY`);
    for (const k of ['unit_price', 'amount'] as const) if (r[k] !== '' && !MONEY_RE.test(r[k])) issues.push(`row ${i + 1}: ${k} "${r[k]}" is not like 1,234.50`);
  });
  for (const [k, v] of Object.entries(spec.totals)) if (v != null && !MONEY_RE.test(v)) issues.push(`totals.${k} "${v}" is not like 1,234.50`);
  return issues;
}

const TOTAL_LABELS: [keyof SampleSpec['totals'], string][] = [
  ['total_charges', 'TOTAL CHARGES'],
  ['adjustments', 'ADJUSTMENTS'],
  ['payments', 'PAYMENTS'],
  ['balance_due', 'BALANCE DUE'],
];

const CSS = `
@page { size: letter; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body { font-family: "Helvetica Neue", Helvetica, Arial, sans-serif; color: #111; background: #fff;
  font-variant-numeric: tabular-nums; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.page { width: 8.5in; height: 11in; position: relative; overflow: hidden; break-after: page; background: #fff; }
.page:last-child { break-after: auto; }
@media screen { body { background: #fff; } .page { margin: 0 auto 24px; outline: 1px solid #c9c9c9; } }
.band { background: #ececec; border-bottom: 1px solid #9a9a9a; padding: 10px 0.6in 9px; }
.band p { margin: 0; letter-spacing: 0.04em; }
.band .en { font-size: 11.5pt; font-weight: 700; }
.band .es { font-size: 9.5pt; font-weight: 400; margin-top: 2px; }
.content { padding: 20px 0.6in 0; }
h1 { font-size: 15pt; margin: 0 0 6px; letter-spacing: 0.02em; }
.facility { font-size: 9.5pt; margin: 0 0 12px; color: #222; }
.meta { display: flex; justify-content: space-between; align-items: flex-end; font-size: 9.5pt; margin-bottom: 14px; }
.meta dl { margin: 0; display: grid; grid-template-columns: auto auto; column-gap: 10px; row-gap: 3px; }
.meta dt { font-weight: 700; } .meta dd { margin: 0; }
.meta .pageno { font-weight: 700; }
table.items { width: 100%; border-collapse: collapse; font-size: 10pt; table-layout: fixed; }
table.items th { font-size: 9pt; font-weight: 700; letter-spacing: 0.03em; text-align: left; padding: 6px 7px; border-bottom: 1.5px solid #333; white-space: nowrap; }
table.items td { padding: 6px 7px; border-bottom: 1px solid #dcdcdc; vertical-align: top; }
table.items .r { text-align: right; }
table.items td.desc { overflow-wrap: anywhere; }
table.totals { margin: 18px 0 0 auto; border-collapse: collapse; font-size: 10pt; }
table.totals th { text-align: left; padding: 5px 7px 5px 0; font-weight: 700; letter-spacing: 0.03em; }
table.totals td { text-align: right; padding: 5px 7px 5px 40px; min-width: 1.3in; }
table.totals tr.due th, table.totals tr.due td { border-top: 1.5px solid #333; }
.note { font-size: 8.5pt; color: #444; margin-top: 22px; max-width: 5.2in; }
.margin-mark { position: absolute; top: 50%; right: 0.12in; transform: translateY(-50%) rotate(90deg); transform-origin: center;
  font-size: 7pt; color: #c4c4c4; letter-spacing: 0.08em; white-space: nowrap; width: 0; display: flex; justify-content: center; }
.foot { position: absolute; left: 0.6in; right: 0.6in; bottom: 0.4in; border-top: 1px solid #9a9a9a; padding-top: 6px;
  display: flex; justify-content: space-between; font-size: 8pt; color: #333; }
`;

function rowHtml(r: SampleRow, showMod: boolean): string {
  return `<tr><td>${esc(r.date)}</td><td>${esc(r.rev)}</td><td>${esc(r.code)}</td>${showMod ? `<td>${esc(r.mod)}</td>` : ''}`
    + `<td class="desc">${esc(r.description)}</td><td class="r">${esc(r.qty)}</td><td class="r">${esc(r.unit_price)}</td><td class="r">${esc(r.amount)}</td></tr>`;
}

export function renderHtml(spec: SampleSpec): string {
  const pages = paginate(spec);
  const n = pages.length;
  const mod = spec.show_modifiers;
  const cols = mod ? [84, 50, 64, 46, null, 46, 86, 90] : [84, 50, 64, null, 46, 86, 90];
  const colgroup = `<colgroup>${cols.map((w) => (w ? `<col style="width:${w}px">` : '<col>')).join('')}</colgroup>`;
  const head = `<thead><tr><th>DATE</th><th>REV</th><th>CODE</th>${mod ? '<th>MOD</th>' : ''}<th>DESCRIPTION</th><th class="r">QTY</th><th class="r">UNIT PRICE</th><th class="r">AMOUNT</th></tr></thead>`;
  const totalsRows = TOTAL_LABELS.filter(([k]) => spec.totals[k] != null)
    .map(([k, label]) => `<tr${k === 'balance_due' ? ' class="due"' : ''}><th>${label}</th><td>${esc(spec.totals[k]!)}</td></tr>`).join('');
  const body = pages.map((rows, i) => {
    const last = i === n - 1;
    return `<section class="page" data-page="${i + 1}">
  <div class="band"><p class="en">${esc(WATERMARK_EN)}</p><p class="es">${esc(WATERMARK_ES)}</p></div>
  <div class="margin-mark"><span>${esc(WATERMARK_EN)}</span></div>
  <div class="content">
    <h1>ITEMIZED STATEMENT (SYNTHETIC)</h1>
    <p class="facility">Facility named for price-reference matching: ${esc(spec.facility_label)}. This document was not issued by that hospital.</p>
    <div class="meta">
      <dl>
        <dt>Statement period:</dt><dd>${esc(spec.statement_period.from)} to ${esc(spec.statement_period.to)}</dd>
        <dt>Patient type:</dt><dd>Outpatient</dd>
        <dt>Payer status:</dt><dd>${esc(spec.payer_label)}</dd>
      </dl>
      <div class="pageno">Page ${i + 1} of ${n}</div>
    </div>
    <table class="items">${colgroup}${head}<tbody>${rows.map((r) => rowHtml(r, mod)).join('')}</tbody></table>
    ${last && totalsRows ? `<table class="totals"><tbody>${totalsRows}</tbody></table>` : ''}
    ${last ? '<p class="note">Synthetic document made for a software demonstration. It describes no real patient or visit.</p>' : ''}
  </div>
  <div class="foot"><span>${esc(WATERMARK_EN)} · ${esc(WATERMARK_ES)}</span><span>Page ${i + 1} of ${n}</span></div>
</section>`;
  }).join('\n');
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>${esc(`Synthetic itemized statement ${spec.id}`)}</title>
<meta name="robots" content="noindex"><style>${CSS}</style></head>
<body>
${body}
</body></html>
`;
}

export interface RenderMeta {
  id: string;
  spec_sha256: string;
  pages: number;
  rows: number;
  renderer: string;
  chromium: string;
  png_width: number;
}

export async function renderSample(id: string, browser: Browser): Promise<RenderMeta> {
  const { spec, raw, dir } = loadSpec(id);
  for (const issue of lintSpec(spec)) console.warn(`[${id}] format: ${issue}`);
  const html = renderHtml(spec);
  writeFileSync(path.join(dir, 'bill.html'), html);

  const ctx = await browser.newContext({ viewport: { width: 850, height: 1100 }, deviceScaleFactor: 2 });
  try {
    const page = await ctx.newPage();
    await page.setContent(html, { waitUntil: 'load' });
    const overflow = await page.evaluate(() => [...document.querySelectorAll('.page')].flatMap((p, i) => {
      const content = p.querySelector('.content')!.getBoundingClientRect();
      const foot = p.querySelector('.foot')!.getBoundingClientRect();
      return content.bottom > foot.top - 4 ? [i + 1] : [];
    }));
    if (overflow.length) throw new Error(`[${id}] content overflows page(s) ${overflow.join(', ')}; lower rows_per_page`);

    const png = await page.screenshot({ fullPage: true, type: 'png' });
    writeFileSync(path.join(dir, 'bill.png'), png);
    const pageShots: Buffer[] = [];
    for (const el of await page.locator('.page').all()) pageShots.push(await el.screenshot({ type: 'png' }));
    await page.emulateMedia({ media: 'print' });
    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true, tagged: true });
    writeFileSync(path.join(dir, 'bill.pdf'), pdf);

    // Image-only PDF (no text layer), standing in for a scanned statement.
    const scanHtml = `<!DOCTYPE html><html><head><style>@page{size:letter;margin:0}html,body{margin:0}
      img{display:block;width:8.5in;height:11in;break-after:page}img:last-child{break-after:auto}</style></head><body>`
      + pageShots.map((b) => `<img src="data:image/png;base64,${b.toString('base64')}">`).join('') + '</body></html>';
    const scan = await ctx.newPage();
    await scan.setContent(scanHtml, { waitUntil: 'load' });
    await scan.emulateMedia({ media: 'print' });
    writeFileSync(path.join(dir, 'bill-scan.pdf'), await scan.pdf({ preferCSSPageSize: true, printBackground: true }));
  } finally {
    await ctx.close();
  }

  const pctx = await browser.newContext({ viewport: { width: 850, height: 1100 }, deviceScaleFactor: 1.25 });
  try {
    const page = await pctx.newPage();
    await page.setContent(html, { waitUntil: 'load' });
    await page.locator('.page').first().screenshot({ path: path.join(dir, 'preview.png') });
  } finally {
    await pctx.close();
  }

  const meta: RenderMeta = {
    id,
    spec_sha256: createHash('sha256').update(raw).digest('hex'),
    pages: paginate(spec).length,
    rows: spec.rows.length,
    renderer: 'scripts/samples/render.ts',
    chromium: browser.version(),
    png_width: 1700,
  };
  writeFileSync(path.join(dir, 'render-meta.json'), JSON.stringify(meta, null, 2) + '\n');
  return meta;
}

export function listSampleIds(): string[] {
  if (!existsSync(SAMPLES_DIR)) return [];
  return readdirSync(SAMPLES_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(path.join(SAMPLES_DIR, d.name, 'spec.json')))
    .map((d) => d.name)
    .sort();
}

async function main() {
  const arg = process.argv[2];
  if (!arg) {
    console.error('usage: node --import tsx scripts/samples/render.ts <id> | --all');
    process.exit(2);
  }
  const ids = arg === '--all' ? listSampleIds() : [arg];
  const browser = await chromium.launch();
  try {
    for (const id of ids) {
      const meta = await renderSample(id, browser);
      console.log(`rendered ${id}: ${meta.pages} page(s), ${meta.rows} row(s) → data/samples/${id}/{bill.html,bill.pdf,bill-scan.pdf,bill.png,preview.png}`);
    }
  } finally {
    await browser.close();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error(e); process.exit(1); });
}

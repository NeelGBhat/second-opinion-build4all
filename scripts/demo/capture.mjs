// demo:capture — real captures of this release for the film kit (docs/demo/):
// screenshots at 1920×1080 (1536×864 CSS px at 125%), a source-receipt crop, a 390 px mobile shot, print-ready letters
// (EN/ES PDF via the app's print stylesheet) and, with --video, a silent Playwright dry run paced to RUN-OF-SHOW.md.
// Usage: pnpm demo:capture [--url=http://localhost:3000] [--video]
import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync, renameSync, rmSync, readdirSync } from 'node:fs';

const BASE = process.argv.find((a) => a.startsWith('--url='))?.slice(6) ?? 'http://localhost:3000';
const VIDEO = process.argv.includes('--video');
const OUT = 'docs/demo';
const SHOTS = `${OUT}/screenshots`;
mkdirSync(SHOTS, { recursive: true });
try { await fetch(BASE); } catch { console.error(`Nothing at ${BASE}. Start it first: pnpm demo:local`); process.exit(1); }

const browser = await chromium.launch();
const desk = { viewport: { width: 1536, height: 864 }, deviceScaleFactor: 1.25 };

async function sampleA(page, { units = true, selfPay = true } = {}) {
  await page.goto(`${BASE}/upload`);
  await page.getByRole('button', { name: 'Use sample A' }).click();
  await page.waitForURL('**/confirm');
  if (selfPay) await page.getByLabel(/I confirm I’m paying/).check();
  if (units) { const s = page.getByRole('button', { name: /^Use .* for line \d+$/ }); while (await s.count()) await s.first().click(); }
}
const runChecks = async (page) => { await page.getByRole('button', { name: 'Run the checks' }).click(); await page.waitForURL('**/results'); await page.getByRole('heading', { level: 1 }).waitFor(); };
const top = (page) => page.evaluate(() => window.scrollTo(0, 0));

// ---------- stills
{
  const ctx = await browser.newContext(desk);
  const page = await ctx.newPage();
  const shot = (name, opts = {}) => page.screenshot({ path: `${SHOTS}/${name}.png`, ...opts });
  await page.goto(BASE); await shot('01-home');
  await page.goto(`${BASE}/upload`); await shot('02-upload');
  await sampleA(page); await top(page); await shot('03-confirm');
  await page.getByRole('heading', { name: /Lines on the bill/ }).scrollIntoViewIfNeeded(); await page.mouse.wheel(0, -60); await shot('04-confirm-lines');
  await runChecks(page); await top(page); await shot('05-results');
  const arith = page.getByRole('region', { name: 'Start here' }).locator('article').first();
  await arith.screenshot({ path: `${SHOTS}/06-finding-arithmetic.png` });
  const cash = page.locator('article').filter({ hasText: 'Published discounted cash price is lower: PROCHLORPERAZINE' });
  await cash.getByText('Show the calculation').click();
  await cash.locator('details').screenshot({ path: `${SHOTS}/07-receipt-source-crop.png` });
  await page.getByRole('region', { name: /Lines we couldn’t fully check/ }).screenshot({ path: `${SHOTS}/08-declined.png` });
  const d = page.locator('details#your-lines'); if ((await d.getAttribute('open')) === null) await d.locator('summary').click();
  await page.getByTestId('rs-qty-L3').fill('3'); await top(page); await shot('09-after-edit-qty3');
  await page.getByTestId('rs-qty-L3').fill('2');
  await page.getByRole('link', { name: 'Write the letter' }).click(); await page.waitForURL('**/letter'); await page.getByTestId('letter-text').waitFor(); await shot('10-letter-en');
  await page.emulateMedia({ media: 'print' }); await shot('12-print-preview'); await page.emulateMedia({ media: 'screen' });
  await page.pdf({ path: `${OUT}/letter-example-en.pdf`, format: 'Letter', printBackground: false });
  await page.getByRole('button', { name: 'Español' }).click(); await page.waitForTimeout(200); await shot('11-letter-es');
  await page.pdf({ path: `${OUT}/letter-example-es.pdf`, format: 'Letter', printBackground: false });
  await page.getByRole('button', { name: 'English' }).click();
  await page.goto(`${BASE}/about-the-data`); await shot('13-about-the-data');
  await ctx.close();
}
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await sampleA(page); await runChecks(page); await top(page);
  await page.screenshot({ path: `${SHOTS}/14-mobile-results.png` });
  await ctx.close();
}

// ---------- silent dry run (paced to the run-of-show beats; ~2:50)
if (VIDEO) {
  const vdir = `${OUT}/.video-tmp`; rmSync(vdir, { recursive: true, force: true });
  const ctx = await browser.newContext({ viewport: { width: 1536, height: 864 }, recordVideo: { dir: vdir, size: { width: 1536, height: 864 } } });
  const page = await ctx.newPage();
  const hold = (s) => page.waitForTimeout(s * 1000);
  const glide = async (loc) => { await loc.scrollIntoViewIfNeeded(); await hold(0.6); };
  // 0:00–0:18 the bill, line 3
  await page.setContent(`<body style="margin:0;background:#f5f6f4;display:grid;place-items:center;height:100vh"><img src="${BASE}/samples/A/preview.png" style="height:96vh;box-shadow:0 1px 4px #0002"></body>`);
  await hold(18);
  // 0:18–0:37 the hospital's dated file
  await page.goto(`${BASE}/about-the-data`); await hold(4);
  await glide(page.getByRole('heading', { name: 'Public references' })); await hold(14);
  // 0:37–1:35 sample → confirm → run → calculation → declined → edit
  await page.goto(`${BASE}/upload`); await hold(3);
  await page.getByRole('button', { name: 'Use sample A' }).click(); await page.waitForURL('**/confirm'); await hold(4);
  await glide(page.getByRole('heading', { name: /Lines on the bill/ })); await hold(3);
  const s = page.getByRole('button', { name: /^Use .* for line \d+$/ }); while (await s.count()) { await s.first().click(); await hold(1); }
  await glide(page.getByLabel(/I confirm I’m paying/)); await page.getByLabel(/I confirm I’m paying/).check(); await hold(2);
  await glide(page.getByRole('button', { name: 'Run the checks' })); await hold(1);
  await runChecks(page); await hold(7);
  await glide(page.getByRole('heading', { name: 'Start here' })); await hold(8);
  const cash = page.locator('article').filter({ hasText: 'Published discounted cash price is lower: PROCHLORPERAZINE' });
  await glide(cash); await cash.getByText('Show the calculation').click(); await hold(7);
  await glide(page.getByRole('heading', { name: /Lines we couldn’t fully check/ })); await hold(7);
  const d = page.locator('details#your-lines'); await glide(d); if ((await d.getAttribute('open')) === null) await d.locator('summary').click(); await hold(1);
  await page.getByTestId('rs-qty-L3').fill('3'); await hold(1.5); await top(page); await hold(5);
  await glide(d); await page.getByTestId('rs-qty-L3').fill('2'); await hold(1); await top(page); await hold(1);
  // 1:35–2:00 letter, Spanish, print
  await page.getByRole('link', { name: 'Write the letter' }).click(); await page.waitForURL('**/letter'); await hold(9);
  await page.getByRole('button', { name: 'Español' }).click(); await hold(6);
  await page.getByRole('button', { name: 'English' }).click(); await page.emulateMedia({ media: 'print' }); await hold(7); await page.emulateMedia({ media: 'screen' });
  // 2:00–2:30 architecture + eval
  await page.setContent(`<body style="margin:0;background:#f5f6f4">${readFileSync(`${OUT}/architecture.svg`, 'utf8').replace('<svg ', '<svg style="width:100vw;height:100vh" ')}</body>`); await hold(14);
  const ev = JSON.parse(readFileSync('reports/eval/latest.json', 'utf8'));
  await page.setContent(`<body style="margin:0;background:#1c2321;color:#e8ecf8;font:28px/1.5 ui-monospace,Menlo,monospace;padding:64px">
    <div>$ pnpm eval</div><div style="margin-top:16px">eval: ${ev.passed}/${ev.rows.length} pass · TP ${ev.totals.tp} FP ${ev.totals.fp} FN ${ev.totals.fn} · abstentions ${ev.totals.abstain_hit}/${ev.totals.abstain_expected} · headline ${ev.headline_exact}/${ev.rows.length}</div>
    <div style="margin-top:32px;color:#aeb7b2;font-size:22px">${ev.caveat}</div></body>`); await hold(16);
  // 2:30–2:50 back to the product
  await page.goto(BASE); await hold(20);
  await ctx.close();
  const f = readdirSync(vdir).find((x) => x.endsWith('.webm'));
  renameSync(`${vdir}/${f}`, `${OUT}/dry-run.webm`); rmSync(vdir, { recursive: true, force: true });
  console.log(`video → ${OUT}/dry-run.webm`);
}
await browser.close();
console.log(`captures → ${SHOTS}/ (${readdirSync(SHOTS).length} files), ${OUT}/letter-example-{en,es}.pdf`);

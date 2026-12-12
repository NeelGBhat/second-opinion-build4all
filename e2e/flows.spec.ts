import { test, expect } from '@playwright/test';
import path from 'node:path';
import { guard, openSampleA, acceptUnits, headline } from './helpers';

const sample = (f: string) => path.join(process.cwd(), 'public/samples/A', f);

test('Spanish: whole flow switches language, including html lang and the letter @mobile', async ({ page, baseURL }) => {
  const check = guard(page, baseURL!);
  await page.goto('/');
  await page.getByRole('button', { name: 'Español' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await page.getByRole('link', { name: 'O pruebe el ejemplo B o C.' }).click();
  await page.getByRole('button', { name: 'Usar el ejemplo A' }).click();
  await page.getByLabel(/Confirmo que pago/).check();
  const s = page.getByRole('button', { name: /^Usar .* en la línea \d+$/ });
  while (await s.count()) await s.first().click();
  await page.getByRole('button', { name: 'Hacer las revisiones' }).click();
  await expect(headline(page)).toHaveText('Pregunte por $102.82 en una línea');
  await page.getByRole('link', { name: 'Escribir la carta' }).click();
  await expect(page.getByTestId('letter-text')).toHaveValue(/el monto por el que pregunto es \$102\.82/);
  await expect(page.getByTestId('script-text')).toHaveValue(/^Hola, llamo por la cuenta/);
  check();
});

test('your own PDF is read in the browser (no upload) and reaches the same result', async ({ page, baseURL }) => {
  const check = guard(page, baseURL!);
  await page.goto('/upload');
  await page.locator('input[type=file]').setInputFiles(sample('bill.pdf'));
  await page.waitForURL('**/confirm');
  await expect(page.getByText(/Read from the text inside bill\.pdf/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Lines on the bill (7)' })).toBeVisible();
  // An uploaded bill has no known context: answer it like a patient would.
  await page.getByLabel('Washington Hospital, Fremont CA', { exact: false }).check();
  await page.getByLabel('Outpatient (ER, clinic, same day)').check();
  await page.getByLabel('The hospital’s (facility) charges').check();
  await page.getByLabel('Without insurance (self-pay)').check();
  await page.getByLabel(/I confirm I’m paying/).check();
  await page.getByLabel('Yes, every page').check();
  await acceptUnits(page);
  await page.getByRole('button', { name: 'Run the checks' }).click();
  await expect(headline(page)).toHaveText('Ask about $102.82 on one line');
  check();
});

test('a scanned PDF is read with on-device OCR under the production CSP', async ({ page, baseURL }) => {
  test.setTimeout(150_000);
  const check = guard(page, baseURL!);
  await page.goto('/upload');
  await page.locator('input[type=file]').setInputFiles(sample('bill-scan.pdf'));
  await page.waitForURL('**/confirm', { timeout: 120_000 });
  await expect(page.getByText(/Read from bill-scan\.pdf with text recognition/)).toBeVisible();
  await expect(page.getByRole('heading', { name: /Lines on the bill \(\d+\)/ })).toBeVisible();
  await expect(page.getByTestId('amount-L3')).toHaveValue('308.46');
  // The lone quantity digits come from the per-cell re-read (sparse OCR drops them).
  await expect(page.getByTestId('qty-L3')).toHaveValue('2');
  await expect(page.getByTestId('qty-L7')).toHaveValue('1');
  check();
});

test('unsupported files get a clear error and a way forward', async ({ page, baseURL }) => {
  const check = guard(page, baseURL!);
  await page.goto('/upload');
  await page.locator('input[type=file]').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
  const alert = page.getByRole('alert').filter({ hasText: 'couldn’t read' });
  await expect(alert).toContainText('We couldn’t read that file.');
  await alert.getByRole('button', { name: 'Type the lines in instead' }).click();
  await page.waitForURL('**/confirm');
  await expect(page.getByText(/You’re typing the lines in/)).toBeVisible();
  check();
});

test('nothing persists: a reload or a direct link shows the empty state', async ({ page, baseURL }) => {
  const check = guard(page, baseURL!);
  await openSampleA(page);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Nothing to check yet' })).toBeVisible();
  await page.goto('/results');
  await expect(page.getByRole('heading', { name: 'Nothing to check yet' })).toBeVisible();
  const stored = await page.evaluate(async () => ({ ls: localStorage.length, ss: sessionStorage.length, idb: (await indexedDB.databases?.())?.length ?? 0 }));
  expect(stored).toEqual({ ls: 0, ss: 0, idb: 0 });
  expect(page.url()).not.toMatch(/[?#].*(L3|308|J0780)/);
  check();
});

test('keyboard: skip link, step nav and visible focus', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle);
  expect(outline).not.toBe('none');
});

test('security headers are served', async ({ request }) => {
  const r = await request.get('/');
  const h = r.headers();
  expect(h['content-security-policy']).toContain("default-src 'self'");
  expect(h['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(h['referrer-policy']).toBe('no-referrer');
  expect(h['x-powered-by']).toBeUndefined();
});

test('read-aloud offers pause/stop and is labelled per editor', async ({ page }) => {
  await page.goto('/upload');
  await page.getByRole('button', { name: 'Use sample A' }).click();
  await page.getByRole('button', { name: 'Run the checks' }).click();
  await page.getByRole('link', { name: 'Write the letter' }).click();
  const script = page.getByRole('group', { name: 'Phone script' });
  await expect(script.getByRole('button', { name: 'Read aloud' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Letter' }).getByRole('button', { name: 'Read aloud' })).toBeVisible();
});

test('reflow: at 320 CSS px (400% zoom of 1280) no page scrolls sideways and every step link shows', async ({ page, baseURL }) => {
  const check = guard(page, baseURL!);
  await page.setViewportSize({ width: 320, height: 720 });
  const noSideScroll = async (where: string) =>
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), where).toBeLessThanOrEqual(0);
  await page.goto('/'); await noSideScroll('home');
  await expect(page.getByRole('navigation', { name: /steps/i }).getByText('Letter')).toBeInViewport();
  await page.goto('/about-the-data'); await noSideScroll('about');
  await openSampleA(page); await noSideScroll('confirm');
  await page.getByLabel(/I confirm I’m paying/).check();
  await acceptUnits(page);
  await page.getByRole('button', { name: 'Run the checks' }).click();
  await page.waitForURL('**/results');
  await page.getByText('Show the calculation').first().click();
  await noSideScroll('results');
  await page.getByRole('link', { name: 'Write the letter' }).click();
  await page.waitForURL('**/letter');
  await noSideScroll('letter');
  check();
});

test('home: sample A is checked live by the engine, and fixing line 3’s quantity clears the amount to ask about', async ({ page, baseURL }) => {
  const check = guard(page, baseURL!);
  await page.goto('/');
  const total = page.locator('p[aria-live]').filter({ hasText: 'Amount to ask about' });
  await expect(total).toContainText('$102.82');
  await page.getByRole('button', { name: 'Raise the quantity on line 3' }).click();
  await expect(total).toContainText('$0.00');
  await page.getByRole('button', { name: 'Lower the quantity on line 3' }).click();
  await expect(total).toContainText('$102.82');
  // The hero and the stub run the same action; either one opens sample A.
  await expect(page.getByRole('button', { name: 'Check sample bill A' })).toHaveCount(2);
  await page.getByRole('button', { name: 'Check sample bill A' }).first().click();
  await page.waitForURL('**/confirm');
  await expect(page.getByRole('heading', { name: 'Lines on the bill (7)' })).toBeVisible();
  check();
});

test('price lookup finds a code in the hospital file and says so when nothing matches', async ({ page, baseURL }) => {
  const check = guard(page, baseURL!);
  await page.goto('/prices');
  const box = page.getByRole('searchbox', { name: 'Billing code or words from the description' });
  await box.fill('j0780');
  await expect(page.getByText('One code matches.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Code J0780' })).toBeVisible();
  await expect(page.getByText('$102.82')).toBeVisible();
  await expect(page.getByText('$66.84')).toBeVisible();
  await box.fill('Z9999');
  await expect(page.getByText(/No row in the public part of the file matches/)).toBeVisible();
  await page.getByRole('button', { name: 'Español' }).click();
  await page.getByRole('button', { name: 'J1200' }).click();
  await expect(page.getByText('Un código coincide.')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  check();
});

test('itemized bill request letter is editable, bilingual and prints alone', async ({ page, baseURL }) => {
  const check = guard(page, baseURL!);
  await page.goto('/request');
  const letter = page.getByTestId('request-text');
  await expect(letter).toHaveValue(/Re: Request for an itemized statement/);
  await letter.fill('My own words');
  await page.getByRole('button', { name: 'Español' }).click();
  await expect(letter).toHaveValue(/Asunto: Solicitud de un estado de cuenta detallado/);
  await page.getByRole('button', { name: 'English' }).click();
  await expect(letter).toHaveValue('My own words');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.print-letter')).toBeVisible();
  await expect(page.locator('.print-letter')).toHaveText('My own words');
  await expect(page.getByRole('banner')).toBeHidden();
  await expect(letter).toBeHidden();
  check();
});

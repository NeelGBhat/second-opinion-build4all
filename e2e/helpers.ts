import { expect, type Page } from '@playwright/test';

/** Fails the test on console errors, page errors or any request leaving the origin. */
export function guard(page: Page, baseURL: string) {
  const problems: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error' && !/^Estimating resolution as \d+$/.test(m.text())) problems.push(`console: ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith(baseURL) && !u.startsWith('data:') && !u.startsWith('blob:')) problems.push(`off-origin: ${u}`);
    if (r.method() !== 'GET' && r.method() !== 'HEAD') problems.push(`${r.method()} ${u}`);
  });
  return () => expect(problems, problems.join('\n')).toEqual([]);
}

export async function openSampleA(page: Page) {
  await page.goto('/upload');
  await page.getByRole('button', { name: 'Use sample A' }).click();
  await page.waitForURL('**/confirm');
}

/** Accept every unit suggestion (they disappear when accepted). */
export async function acceptUnits(page: Page) {
  const s = page.getByRole('button', { name: /^Use .* for line \d+$/ });
  while (await s.count()) await s.first().click();
}

export const headline = (page: Page) => page.getByRole('heading', { level: 1 });

/** Open the "Correct a number on the bill" panel without toggling it shut if it is already open. */
export async function openYourLines(page: Page) {
  const d = page.locator('details#your-lines');
  if ((await d.getAttribute('open')) === null) await d.locator('summary').click();
  await expect(d).toHaveAttribute('open', '');
}

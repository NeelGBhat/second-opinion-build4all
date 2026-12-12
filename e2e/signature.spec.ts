import { test, expect } from '@playwright/test';
import { guard, openSampleA, acceptUnits, headline, openYourLines } from './helpers';

test('signature moment: one quantity edit updates finding, receipt, amount and letter together @mobile', async ({ page, baseURL }) => {
  const check = guard(page, baseURL!);
  await openSampleA(page);
  await page.getByLabel(/I confirm I’m paying/).check();
  await acceptUnits(page);
  await page.getByRole('button', { name: 'Run the checks' }).click();
  await page.waitForURL('**/results');

  await expect(headline(page)).toHaveText('Ask about $102.82 on one line');
  const top = page.getByRole('region', { name: 'Start here' });
  await expect(top).toContainText('PROCHLORPERAZINE');
  // The top finding opens with its receipt showing.
  await expect(top.getByText('Show the calculation').first()).toBeVisible();
  await expect(top.getByText('2 × $102.82 = $205.64; the bill prints $308.46, a difference of $102.82').first()).toBeVisible();
  await expect(page.getByText('$71.96', { exact: true })).toBeVisible(); // R6 cash-price difference at qty 2

  await top.getByRole('button', { name: 'Correct line 3' }).click();
  const qty = page.getByTestId('rs-qty-L3');
  await expect(qty).toBeFocused();
  await qty.fill('3');

  await expect(headline(page)).toHaveText('No arithmetic errors, but 3 questions worth asking');
  await expect(page.getByText('$107.94', { exact: true })).toBeVisible(); // R6 recomputed at qty 3
  await expect(page.getByText('$71.96', { exact: true })).toHaveCount(0);

  await page.getByRole('link', { name: 'Write the letter' }).click();
  await page.waitForURL('**/letter');
  const letter = page.getByTestId('letter-text');
  await expect(letter).not.toHaveValue(/the amount I am asking about/);
  await expect(letter).toHaveValue(/\$107\.94 for a quantity of 3/);

  // Back to results, restore qty 2: letter follows (no manual edits made yet).
  await page.getByRole('link', { name: 'Back to results' }).click();
  await openYourLines(page);
  await page.getByTestId('rs-qty-L3').fill('2');
  await expect(headline(page)).toHaveText('Ask about $102.82 on one line');
  await page.getByRole('link', { name: 'Write the letter' }).click();
  await expect(page.getByTestId('letter-text')).toHaveValue(/the amount I am asking about is \$102\.82\./);
  check();
});

test('letter edits are kept, and a results change offers an explicit rebuild', async ({ page, baseURL }) => {
  const check = guard(page, baseURL!);
  await openSampleA(page);
  await acceptUnits(page);
  await page.getByRole('button', { name: 'Run the checks' }).click();
  await page.getByRole('link', { name: 'Write the letter' }).click();
  const letter = page.getByTestId('letter-text');
  await letter.fill((await letter.inputValue()).replace('[Your name]', 'Pat Example'));
  await page.getByRole('link', { name: 'Back to results' }).click();
  await openYourLines(page);
  await page.getByTestId('rs-qty-L3').fill('3');
  await page.getByRole('link', { name: 'Write the letter' }).click();
  await expect(page.getByTestId('letter-text')).toHaveValue(/Pat Example/);
  await expect(page.getByText(/Your results or language changed/)).toBeVisible();
  await page.getByRole('button', { name: 'Rebuild from current results' }).click();
  await expect(page.getByTestId('letter-text')).not.toHaveValue(/Pat Example/);
  check();
});

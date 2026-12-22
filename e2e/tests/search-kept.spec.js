// Spec 033, story 3: reloading the search shows the same results, and only this tab knows what was looked for.
import { expect, test } from '@playwright/test';

import { owner, query } from './helpers.js';

const summary = (page, text) => page.getByRole('button', { name: text }).filter({ visible: true });

/** From the welcome screen, as anyone would. */
const lookFor = async (page, postalCode, service) => {
  await page.goto('/');
  await page.getByLabel('Tu código postal').fill(postalCode);
  await page.getByRole('radio', { name: service }).click();
  await page.getByRole('button', { name: 'Buscar cuidador' }).click();
};

test('reloading brings the same search back, out of the address and out of other tabs', async ({
  page,
  context,
}) => {
  await lookFor(page, '46006', 'Paseos');
  await expect(summary(page, /^46006 · Paseos/)).toBeVisible();
  await page.reload();
  await expect(summary(page, /^46006 · Paseos/)).toBeVisible();

  // What is changed afterwards is what comes back.
  await summary(page, /^46006 · Paseos/).click();
  const box = page.getByLabel('Código postal').filter({ visible: true });
  await box.fill('46001');
  await page.getByRole('button', { name: 'Buscar', exact: true }).filter({ visible: true }).click();
  await expect(summary(page, /^46001 · Paseos/)).toBeVisible();
  await page.reload();
  await expect(summary(page, /^46001 · Paseos/)).toBeVisible();
  expect(page.url()).not.toContain('4600');

  const other = await context.newPage();
  await other.goto('/search');
  await expect(other.getByLabel('Código postal').filter({ visible: true })).toHaveValue('');
  await other.close();
});

test('what was looked for goes away with the session', async ({ page }) => {
  const email = await owner(page.request);
  await lookFor(page, '46001', 'Paseos');
  await expect(summary(page, /^46001 · Paseos/)).toBeVisible();
  await page.reload();
  await expect(summary(page, /^46001 · Paseos/)).toBeVisible();

  // Closed somewhere else: this tab finds out on loading.
  await query('delete from session where user_id = (select id from "user" where email = $1)', [
    email,
  ]);
  await page.reload();
  const box = page.getByLabel('Código postal').filter({ visible: true });
  await expect(box).toBeVisible();
  await page.waitForLoadState('networkidle');
  await expect(box).toHaveValue('');
  expect(await page.evaluate(() => JSON.stringify(sessionStorage))).not.toContain('46001');
});

test('closing the session forgets what was looked for', async ({ page }) => {
  await owner(page.request);
  await lookFor(page, '46001', 'Paseos');
  await expect(summary(page, /^46001 · Paseos/)).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify(sessionStorage))).toContain('46001');
  await page.goto('/account');
  await page.getByRole('button', { name: 'Cerrar sesión' }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/$/);
  expect(await page.evaluate(() => JSON.stringify(sessionStorage))).not.toContain('46001');
});

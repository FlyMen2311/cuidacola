// Without spec: an address that does not exist shows a page of the app, in Spanish, with a way back.
import { expect, test } from '@playwright/test';

import { audit } from './helpers.js';

test('an address that does not exist says so, in the app, with a way home', async ({ page }) => {
  const response = await page.goto('/esto-no-existe');
  // Search engines must not keep it as a page.
  expect(response.status()).toBe(404);
  await expect(page.getByText('Unmatched Route')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Esta página no existe' })).toBeVisible();
  await expect.poll(() => audit(page)).toEqual([]);
  await page.getByRole('button', { name: 'Volver al inicio' }).click();
  await expect(page).toHaveURL(/\/$/);
});

import { expect, test } from '@playwright/test';

// TEMPORARY: fails on purpose to check that CI uploads the Playwright results. Removed before merging.
test('the CI keeps what a failed journey saw', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Este texto no existe en la portada')).toBeVisible({ timeout: 1000 });
});

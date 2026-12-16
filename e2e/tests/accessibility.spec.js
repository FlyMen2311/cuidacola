import { expect, test } from '@playwright/test';

import { audit, owner } from './helpers.js';

for (const [name, path] of [
  ['welcome', '/'],
  ['sign in', '/sign-in'],
  ['search', '/search'],
]) {
  test(`${name} has no accessibility violations`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('body')).toBeVisible();
    // The page has to be settled: fonts and the layout of the desktop.
    await page.waitForTimeout(1500);
    expect(await audit(page)).toEqual([]);
  });
}

test('the search with results has no accessibility violations', async ({ page }) => {
  await page.route('https://tiles.openfreemap.org/**', (route) => route.fulfill({ status: 404 }));
  await page.goto('/search');
  await expect(async () => {
    await page.getByLabel('Tu código postal').fill('46006');
    await page.getByRole('button', { name: 'Buscar' }).click();
    await expect(page.getByRole('button', { name: / [A-Z]\./ }).first()).toBeVisible({
      timeout: 3000,
    });
  }).toPass();
  await page.waitForTimeout(1000);
  expect(await audit(page)).toEqual([]);
});

// Zoomed to 200 % a 1440 px window is 720 px wide, and to 400 % it is 360 px: WCAG 1.4.10 asks for
// the content to reflow, with no sideways scrolling, down to 320 px.
for (const width of [720, 320]) {
  test(`nothing scrolls sideways at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ['/', '/sign-in', '/search']) {
      await page.goto(path);
      await page.waitForTimeout(1200);
      const extra = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(extra, `${path} at ${width} px`).toBeLessThanOrEqual(0);
    }
  });
}

test('the screens with a session have no accessibility violations', async ({ page }) => {
  await owner(page.request);
  for (const path of ['/account', '/pets', '/bookings', '/profile']) {
    await page.goto(path);
    await expect(page.locator('body')).toBeVisible();
    await page.waitForTimeout(2000);
    expect(await audit(page), path).toEqual([]);
  }
});

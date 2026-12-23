import { expect, test } from '@playwright/test';

import { audit, query, sitter } from './helpers.js';

// On a phone the back button floats over the header; once the header has scrolled away it needs a bar.
test('a bar with the name takes over from the header of a sitter page', async ({
  page,
  playwright,
  isMobile,
}) => {
  test.skip(!isMobile, 'a desktop has its header in the page');
  const theirs = await playwright.request.newContext();
  const email = await sitter(theirs, 'Vera');
  await theirs.dispose();
  const [{ id }] = await query('select id from "user" where email = $1', [email]);

  // A short phone, so that even a page with little on it scrolls past its header.
  await page.setViewportSize({ width: 390, height: 500 });
  await page.goto(`/sitters/${id}`);
  await expect(page.getByRole('heading', { name: /^Vera/ }).first()).toBeVisible();
  const bar = page.getByTestId('top-bar');
  await expect(bar).toHaveCount(0);

  await page.getByRole('heading', { name: /^Vera/ }).first().hover();
  await page.mouse.wheel(0, 2000);
  await expect(bar).toBeVisible();
  await expect(bar).toContainText('Vera');
  await expect.poll(() => audit(page)).toEqual([]);

  // The bar does not get in the way of the button it holds.
  await page
    .getByRole('link', { name: 'Volver' })
    .or(page.getByRole('button', { name: 'Volver' }))
    .click();
  await expect(page).not.toHaveURL(/\/sitters\//);
});

import { expect, test } from '@playwright/test';

import { audit, sitter } from './helpers.js';

// A card inside a card reads as a mistake: the parts of the offer are rows of one card.
test('no card of the offer sits inside another', async ({ page }) => {
  await sitter(page.request, 'Vera');
  await page.goto('/sitter');
  await expect(page.getByText('Servicios y precios')).toBeVisible();
  const nested = await page.getByRole('switch', { name: 'Paseos' }).evaluate((node) => {
    let cards = 0;
    for (let one = node.parentElement; one; one = one.parentElement) {
      const style = getComputedStyle(one);
      if (style.boxShadow !== 'none' && parseFloat(style.borderRadius) >= 20) cards += 1;
    }
    return cards;
  });
  expect(nested).toBe(1);
  await expect.poll(() => audit(page)).toEqual([]);
});

import { expect, test } from '@playwright/test';

import { audit, sitter } from './helpers.js';

// Spec 024, D10: on a desktop the offer shows beside it how it will look in a search.
test('the offer shows beside it the card of the search, as it is written', async ({
  page,
  isMobile,
}) => {
  await sitter(page.request, 'Vera');
  await page.goto('/sitter');
  const photos = page.getByRole('heading', { name: 'Fotos de tu casa' });

  if (isMobile) {
    // On a phone there is no menu beside it: the photos of the home stay in the offer.
    await expect(photos).toBeVisible();
    return;
  }
  await expect(page.getByRole('textbox', { name: 'Sobre ti' })).toBeVisible();
  await expect(photos).toHaveCount(0);

  const preview = page.getByTestId('offer-preview');
  await expect(preview).toHaveAttribute('aria-hidden', 'true');
  await expect(preview).toContainText('Vera S.');
  await expect(preview).toContainText('9,50');
  await page.getByRole('textbox', { name: 'Precio por paseo' }).fill('12');
  await expect(preview).toContainText('12');
  await expect(preview).not.toContainText('9,50');
  await audit(page);
});

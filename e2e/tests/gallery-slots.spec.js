import { expect, test } from '@playwright/test';

import { API, audit, origin, PICTURE, sitter } from './helpers.js';

// Spec 024, D11: on a desktop the eight places for photos are in sight from the start.
test('the photos of the home show their eight places, the first one large', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'phones keep the list as it was (R1)');
  await sitter(page.request, 'Vera');
  await page.goto('/gallery');
  const slots = page.getByTestId('gallery-slot');
  await expect(slots).toHaveCount(8);
  const choose = page.getByRole('button', { name: 'Elegir fotos' });
  await expect(choose).toBeVisible();
  // The first place is the large one, and with no photo it is where to choose them.
  const first = await slots.first().boundingBox();
  const second = await slots.nth(1).boundingBox();
  expect(first.width).toBeGreaterThan(second.width * 1.8);
  const button = await choose.boundingBox();
  expect(button.x).toBeGreaterThanOrEqual(first.x - 1);
  expect(button.x + button.width).toBeLessThanOrEqual(first.x + first.width + 1);
  // The rules beside, not under.
  await expect(page.getByText('Antes de subirlas')).toBeVisible();
  expect((await page.getByText('Antes de subirlas').boundingBox()).x).toBeGreaterThan(
    first.x + first.width * 2,
  );
  await audit(page);

  const added = await page.request.post(`${API}/me/gallery`, {
    headers: { origin, 'content-type': 'image/png' },
    data: PICTURE,
  });
  expect(added.status()).toBe(201);
  await page.reload();
  // One photo takes the first place; choosing more moves to the next one.
  const photo = page.getByRole('button', { name: 'Foto 1 de 1' });
  await expect(photo).toBeVisible();
  const box = await photo.boundingBox();
  const big = await slots.first().boundingBox();
  expect(Math.abs(box.x - big.x)).toBeLessThan(2);
  expect(Math.abs(box.width - big.width)).toBeLessThan(2);
  await expect(slots).toHaveCount(8);
});

import { expect, test } from '@playwright/test';

import { API, audit, origin, owner } from './helpers.js';

// Spec 024, story 1: the pets of the account are cards that tell what a sitter needs to know, and adding
// one is a card of its own, the last of the grid.
const NOTES = 'Le dan miedo las tormentas. Pienso de pollo dos veces al día.';
const BORN = 2021;

test('the pets are cards with their care, and adding one is the last card', async ({
  page,
  isMobile,
}) => {
  await owner(page.request);
  await page.request.post(`${API}/me/pets`, {
    headers: { origin },
    data: { name: 'Miso', species: 'cat', size: 'small', birthYear: BORN, notes: NOTES },
  });
  if (!isMobile) await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/pets');

  const kira = page.getByRole('button', { name: /^Kira/ });
  const miso = page.getByRole('button', { name: /^Miso/ });
  const add = page.getByRole('link', { name: 'Añadir mascota' });
  await expect(kira).toBeVisible();
  const years = new Date().getFullYear() - BORN;
  await expect(miso.getByText('Gato', { exact: true })).toBeVisible();
  await expect(miso.getByText(`${years} años`, { exact: true })).toBeVisible();
  // The first line of the care, on phones too (decision 2 of the owner).
  await expect(miso.getByText(/^Le dan miedo las tormentas/)).toBeVisible();
  await expect.poll(() => audit(page)).toEqual([]);

  if (!isMobile) {
    // SC-2: at 1440 px the two pets and the card to add one share a row and a width.
    const boxes = await Promise.all([kira, miso, add].map((one) => one.boundingBox()));
    for (const box of boxes) {
      expect(Math.round(box.y)).toBe(Math.round(boxes[0].y));
      expect(Math.abs(box.width - boxes[0].width)).toBeLessThan(2);
    }
  }

  await add.click();
  await expect(page).toHaveURL(/\/pet$/);
});

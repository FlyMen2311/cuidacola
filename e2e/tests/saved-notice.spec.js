// Spec 027, T002: saving says so with a notice that goes away by itself.
import { expect, test } from '@playwright/test';

import { audit, owner } from './helpers.js';

const saved = (page) => page.getByRole('status').filter({ hasText: 'Guardado' });

test('saving the profile says «Guardado», which goes away by itself', async ({ page }) => {
  await owner(page.request);
  await page.goto('/profile');
  await page.getByRole('textbox', { name: 'Municipio' }).fill('Valencia');
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();

  // It stays in sight after going back to the account, and a screen reader hears it.
  await expect(saved(page)).toBeVisible();
  await audit(page);
  await expect(saved(page)).toHaveCount(0, { timeout: 4000 });
});

test('saving twice in a row gives one notice, not two', async ({ page }) => {
  await owner(page.request);
  for (const _ of [1, 2]) {
    await page.goto('/profile');
    await page.getByRole('button', { name: 'Guardar', exact: true }).click();
    await expect(saved(page)).toBeVisible();
  }
  await expect(saved(page)).toHaveCount(1);
});

test('saving a pet says «Guardado» too', async ({ page }) => {
  await owner(page.request);
  await page.goto('/pet');
  await page.getByRole('textbox', { name: 'Nombre' }).fill('Lola');
  await page.getByRole('radio', { name: 'Gato' }).click();
  await page.getByRole('button', { name: 'Guardar mascota' }).click();
  await expect(saved(page)).toBeVisible();
});

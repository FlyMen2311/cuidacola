import { expect, test } from '@playwright/test';

import { audit, owner, sitter } from './helpers.js';

// Saving is at the foot of a long form and what is wrong may be at its top: without taking the person
// there, the button seems to do nothing.
test('saving with something wrong takes to the first field and says so', async ({ page }) => {
  await sitter(page.request, 'Vera');
  await page.goto('/sitter');
  const about = page.getByLabel('Sobre ti', { exact: true });
  await about.fill('Corto');
  await page.getByRole('button', { name: 'Guardar mi oferta' }).click();
  await expect(about).toBeFocused();
  await expect(about).toBeInViewport();
  await expect(about).toHaveAttribute('aria-invalid', 'true');
  // What is wrong is read with the field, not only seen under it.
  await expect(about).toHaveAccessibleDescription(/.+/);
  // And next to the button, for whoever is still looking there.
  await expect(page.getByText('Revisa lo que está en rojo.')).toBeVisible();
  await expect.poll(() => audit(page)).toEqual([]);
  await about.fill('Trabajo desde casa y cuido perros desde hace más de diez años.');
  await expect(page.getByText('Revisa lo que está en rojo.')).toHaveCount(0);
});

test('a choice that is missing is taken to as well', async ({ page }) => {
  await owner(page.request);
  await page.goto('/pet');
  await page.getByLabel('Nombre', { exact: true }).fill('Toby');
  await page.getByRole('button', { name: 'Guardar mascota' }).click();
  await expect(page.getByRole('radiogroup', { name: 'Qué es' })).toBeInViewport();
  await expect(page.getByText('Revisa lo que está en rojo.')).toBeVisible();
});

test('the postal code can be filled in by the browser', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByLabel('Tu código postal')).toHaveAttribute('autocomplete', 'postal-code');
});

test('the town can be filled in by the browser, with the name browsers know', async ({ page }) => {
  await owner(page.request);
  await page.goto('/profile');
  await expect(page.getByLabel('Municipio', { exact: true })).toHaveAttribute(
    'autocomplete',
    'address-level2',
  );
});

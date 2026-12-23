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

test('the cards of the profile share their margin on a phone', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'on a desktop the photo goes beside the form');
  await owner(page.request);
  await page.goto('/profile');
  const left = async (text) => (await page.getByText(text, { exact: true }).boundingBox()).x;
  await expect(page.getByText('Quién eres', { exact: true })).toBeVisible();
  const card = await page
    .getByText('Tu correo, teléfono y código postal nunca se muestran.', { exact: true })
    .boundingBox();
  expect(card.x).toBeCloseTo(await left('Quién eres'), 0);
});

test('an offer with no service takes to them, and one is enough', async ({ page }) => {
  await sitter(page.request, 'Vera');
  await page.goto('/sitter');
  await expect(page.getByLabel('Sobre ti', { exact: true })).toBeVisible();
  const on = page.getByRole('main').getByRole('switch', { name: /^(Alojamiento|Visitas|Paseos)$/ });
  await expect(on).toHaveCount(3);
  for (const one of await on.all()) {
    if ((await one.getAttribute('aria-checked')) === 'true') await one.click();
  }
  const notice = page.getByText('Revisa lo que está en rojo.');
  await page.getByRole('button', { name: 'Guardar mi oferta' }).click();
  await expect(notice).toBeVisible();
  await expect(on.first()).toBeInViewport();
  await on.last().click();
  await expect(notice).toHaveCount(0);
});

test('what no longer applies is no longer wrong', async ({ page }) => {
  await sitter(page.request, 'Vera');
  await page.goto('/sitter');
  await expect(page.getByLabel('Sobre ti', { exact: true })).toBeVisible();
  // Another animal stays, or having none would be wrong as well.
  const cats = page.getByRole('checkbox', { name: 'Gatos' });
  if ((await cats.getAttribute('aria-checked')) !== 'true') await cats.click();
  const sizes = page.getByRole('group', { name: 'Tamaño de los perros' }).getByRole('checkbox');
  for (const one of await sizes.all()) {
    if ((await one.getAttribute('aria-checked')) === 'true') await one.click();
  }
  const notice = page.getByText('Revisa lo que está en rojo.');
  await page.getByRole('button', { name: 'Guardar mi oferta' }).click();
  await expect(notice).toBeVisible();
  await page.getByRole('checkbox', { name: 'Perros' }).click();
  await expect(notice).toHaveCount(0);
});

test('the price of a service that is turned off is no longer wrong', async ({ page }) => {
  await sitter(page.request, 'Vera');
  await page.goto('/sitter');
  const visits = page.getByRole('main').getByRole('switch', { name: 'Visitas' });
  const walks = page.getByRole('main').getByRole('switch', { name: 'Paseos' });
  await expect(walks).toBeVisible();
  // One that stays, with its price, and one that is turned on without it.
  if ((await walks.getAttribute('aria-checked')) !== 'true') await walks.click();
  await page.getByLabel('Precio por paseo', { exact: true }).fill('12');
  if ((await visits.getAttribute('aria-checked')) !== 'true') await visits.click();
  await page.getByLabel('Precio por visita', { exact: true }).fill('');
  const notice = page.getByText('Revisa lo que está en rojo.');
  await page.getByRole('button', { name: 'Guardar mi oferta' }).click();
  await expect(notice).toBeVisible();
  await visits.click();
  await expect(notice).toHaveCount(0);
});

test('a postal code that does not exist is said in its field (spec 041)', async ({ page }) => {
  await owner(page.request);
  await page.goto('/profile');
  const code = page.getByLabel('Código postal', { exact: true });
  await expect(code).toHaveValue('46006');
  await code.fill('46999');
  const save = page.getByRole('button', { name: 'Guardar', exact: true });
  await save.click();
  await expect(code).toBeFocused();
  await expect(code).toHaveAttribute('aria-invalid', 'true');
  await expect(code).toHaveAccessibleDescription('No encontramos ese código postal');
  await expect(page.getByText('Revisa lo que está en rojo.')).toBeVisible();
  await expect.poll(() => audit(page)).toEqual([]);
  // Corrected, it is saved.
  await code.fill('46001');
  await expect(page.getByText('No encontramos ese código postal')).toHaveCount(0);
  await save.click();
  await expect(page).toHaveURL(/\/account$/);
  await page.goto('/profile');
  await expect(code).toHaveValue('46001');
});

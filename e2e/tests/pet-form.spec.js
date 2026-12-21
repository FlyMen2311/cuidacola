import { expect, test } from '@playwright/test';

import { API, audit, owner } from './helpers.js';

// Spec 026: a phone gets the same card in two parts, without the preview beside it.
test('on a phone the pet form is the same card in two parts', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'a desktop is covered below');
  await owner(page.request);
  await page.goto('/pet');
  await expect(page.getByText('Quién es', { exact: true })).toBeVisible();
  await expect(page.getByText('Lo que tiene que saber el cuidador', { exact: true })).toBeVisible();
  await expect(page.getByTestId('pet-preview')).toHaveCount(0);

  await page.getByRole('textbox', { name: 'Nombre' }).fill('Luna');
  const cat = page.getByRole('radio', { name: 'Gato' });
  await cat.click();
  await expect(cat).toBeChecked();
  await page.getByRole('radio', { name: 'Perro' }).click();
  await page.getByRole('radio', { name: 'Grande' }).click();
  await expect(page.getByRole('radio', { name: 'Grande' })).toBeChecked();

  // The age is said beside the year, as on a desktop.
  const year = new Date().getFullYear() - 4;
  await page.getByRole('textbox', { name: 'Año de nacimiento (opcional)' }).fill(String(year));
  await expect(page.getByRole('main').getByText('4 años')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Cancelar' })).toBeVisible();
  await audit(page);
});

// Spec 024, D5: on a desktop the pet form is a card in two parts and beside it the card a sitter will see.
test.describe('desktop', () => {
  test.beforeEach(({ isMobile }) => {
    test.skip(isMobile, 'the preview beside the form is for a desktop');
  });

  test('adding a pet shows, while it is written, what the sitter will see', async ({ page }) => {
    await owner(page.request);
    await page.goto('/pet');
    const preview = page.getByTestId('pet-preview');
    await expect(page.getByText('Lo que verá el cuidador')).toBeVisible();
    // Only to look at: screen readers have the form (R4).
    await expect(preview).toHaveAttribute('aria-hidden', 'true');

    await page.getByRole('textbox', { name: 'Nombre' }).fill('Luna');
    await expect(preview).toContainText('Luna');

    // What it is, chosen with the keyboard too.
    const cat = page.getByRole('radio', { name: 'Gato' });
    await cat.focus();
    await page.keyboard.press('Enter');
    await expect(cat).toBeChecked();
    await expect(preview).toContainText('Gato');
    // Size is for dogs only.
    await page.getByRole('radio', { name: 'Perro' }).click();
    await page.getByRole('radio', { name: 'Grande' }).click();
    await expect(preview).toContainText('Grande');

    // The age is said as the year is written.
    const year = new Date().getFullYear() - 4;
    await page.getByRole('textbox', { name: 'Año de nacimiento (opcional)' }).fill(String(year));
    await expect(page.getByRole('main').getByText('4 años')).toHaveCount(2);

    await page
      .getByRole('textbox', { name: 'Cuidados (opcional)' })
      .fill('Le dan miedo los petardos.');
    await expect(preview).toContainText('Le dan miedo los petardos.');
    await audit(page);

    await page.getByRole('link', { name: 'Cancelar' }).click();
    await expect(page).toHaveURL(/\/pets$/);
  });

  test('editing a pet keeps its photo and its buttons beside the form', async ({ page }) => {
    await owner(page.request);
    const { pets } = await (await page.request.get(`${API}/me/pets`)).json();
    await page.goto(`/pet?id=${pets[0].id}`);
    const name = page.getByRole('textbox', { name: 'Nombre' });
    await expect(name).toHaveValue(pets[0].name);
    const add = page.getByRole('button', { name: 'Añadir foto' });
    await expect(add).toBeVisible();
    // Beside the form, under the preview.
    expect((await add.boundingBox()).x).toBeGreaterThan(
      (await name.boundingBox()).x + (await name.boundingBox()).width,
    );
    await audit(page);
  });
});

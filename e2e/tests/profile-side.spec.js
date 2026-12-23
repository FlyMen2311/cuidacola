import { expect, test } from '@playwright/test';

import { audit, owner } from './helpers.js';

// Spec 024, story 2: on a desktop the profile shows beside its form how others will see you.
test('the profile shows beside its form how others see you', async ({ page, isMobile }) => {
  test.skip(isMobile, 'phones keep the card above the form');
  await owner(page.request);
  const seen = page.getByText('Así te ven los demás');
  const name = page.getByRole('textbox', { name: 'Nombre' });

  // From 1280 px it is on the right of the form, which keeps its width (R2).
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/profile');
  await expect(name).toBeVisible();
  const field = await name.boundingBox();
  expect(Math.round(field.width)).toBeLessThanOrEqual(576);
  expect((await seen.boundingBox()).x).toBeGreaterThan(field.x + field.width);

  // Below, there is no room beside it: it goes above the form.
  await page.setViewportSize({ width: 1100, height: 900 });
  await expect
    .poll(async () => (await seen.boundingBox()).y)
    .toBeLessThan((await name.boundingBox()).y);
});

// Spec 026, D3: editing the profile is a card in three parts, with «Guardar» as wide as its text.
test('editing the profile is a card in three parts', async ({ page }) => {
  await owner(page.request);
  await page.goto('/profile');
  for (const part of ['Quién eres', 'Dónde estás', 'Contacto']) {
    await expect(page.getByText(part, { exact: true })).toBeVisible();
  }
  const save = await page.getByRole('button', { name: 'Guardar', exact: true }).boundingBox();
  const field = await page.getByRole('textbox', { name: 'Nombre' }).boundingBox();
  expect(save.width).toBeLessThan(field.width / 2);
  await audit(page);
});

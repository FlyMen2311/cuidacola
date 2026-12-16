import { expect, test } from '@playwright/test';

import { API, audit, origin, query, sitter } from './helpers.js';
import { panel, subjects } from './reviews.js';
import { unique } from './unique.js';

const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];

test('a visitor reports the profile of a sitter, who reads what to change and is seen again', async ({
  page,
  browser,
}) => {
  const sitterEmail = await sitter(page.request, 'Vera', EVERY_DAY);
  const [{ id }] = await query('select id from "user" where email = $1', [sitterEmail]);
  const email = `e2e-visitor-${unique()}@example.com`;

  // Their own profile has nothing to report.
  await page.goto(`/sitters/${id}`);
  await expect(page.getByRole('heading', { name: /Vera/ }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Denunciar esta ficha' })).toHaveCount(0);

  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(`/sitters/${id}`);
  await visitor.getByRole('button', { name: 'Denunciar esta ficha' }).click();
  // How they behaved is reported from the booking: it is explained, and there is nothing to send.
  await visitor.getByRole('radio', { name: 'Tuve un problema con esta persona' }).click();
  await expect(visitor.getByRole('button', { name: 'Ver mis reservas' })).toBeVisible();
  await expect(visitor.getByRole('button', { name: 'Enviar denuncia' })).toHaveCount(0);
  await expect.poll(() => audit(visitor)).toEqual([]);

  await visitor.getByRole('radio', { name: 'Dice algo falso sobre su experiencia' }).click();
  await visitor.getByLabel('Tu nombre').fill('Leo');
  await visitor.getByLabel('Correo electrónico').fill(email);
  await visitor.getByRole('button', { name: 'Enviar denuncia' }).click();
  await expect(visitor.getByRole('alert')).toBeVisible();
  await visitor.getByLabel(/^Cuéntanos/).fill('Dice que es veterinaria y no lo es');
  await visitor.getByRole('button', { name: 'Enviar denuncia' }).click();
  await expect(visitor.getByText('Gracias. La revisaremos')).toBeVisible();
  await expect.poll(() => subjects(page.request, email)).toEqual(['Hemos recibido tu denuncia']);

  const team = await panel(browser);
  const { version } = await (await team.request.get(`${API}/admin/profile-reports/${id}`)).json();
  const reason = 'La presentación dice que eres veterinaria y no lo has acreditado.';
  const decided = await team.request.put(`${API}/admin/sitters/${id}/decision`, {
    headers: { origin },
    data: { outcomes: ['hidden', 'photo_removed'], hide: ['description'], reason, version },
  });
  expect(decided.status()).toBe(204);
  await team.context().close();
  expect((await visitor.reload()).status()).toBe(404);

  await page.goto('/account');
  await expect(page.getByRole('heading', { name: 'Tu ficha está oculta' })).toBeVisible();
  await expect(page.getByText(reason)).toBeVisible();
  await expect(page.getByText('Añade otra: la que retiramos')).toBeVisible();
  await expect.poll(() => audit(page)).toEqual([]);
  await page.getByRole('button', { name: 'Cambiar mi presentación' }).click();
  await page
    .getByLabel('Sobre ti')
    .fill('Paseo perros por el parque cada tarde, con calma y sin prisas.');
  await page.getByRole('button', { name: 'Guardar mi oferta' }).click();

  // Only the photo is left to change.
  await expect(page.getByRole('heading', { name: 'Hemos retirado tu foto' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cambiar mi presentación' })).toHaveCount(0);
  expect((await visitor.reload()).status()).toBe(200);
  await visitor.context().close();
});

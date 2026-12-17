import { expect, test } from '@playwright/test';

import { API, audit, origin, PICTURE, query, sitter } from './helpers.js';
import { panel } from './reviews.js';
import { unique } from './unique.js';

test('the team removes one photo of a home, and the sitter reads why and is still seen', async ({
  page,
  browser,
}) => {
  const email = await sitter(page.request, 'Vera');
  const [{ id }] = await query('select id from "user" where email = $1', [email]);
  for (let n = 0; n < 3; n += 1) {
    const added = await page.request.post(`${API}/me/gallery`, {
      headers: { origin, 'content-type': 'image/png' },
      data: PICTURE,
    });
    expect(added.status()).toBe(201);
  }
  const { photos } = await (await page.request.get(`${API}/me/gallery`)).json();
  const captions = ['El salón', 'El portal de casa', 'El patio'];
  await page.request.put(`${API}/me/gallery`, {
    headers: { origin },
    data: photos.map((one, n) => ({ id: one.id, caption: captions[n] })),
  });

  const visitor = await browser.newContext();
  const reported = await visitor.request.post(`${API}/sitters/${id}/reports`, {
    headers: { origin },
    data: { reason: 'personal_data', name: 'Leo', email: `e2e-visitor-${unique()}@example.com` },
  });
  expect(reported.ok()).toBe(true);
  // The sitter takes one out before the team looks.
  const gone = await page.request.delete(`${API}/me/gallery/${photos[2].id}`, {
    headers: { origin },
  });
  expect(gone.status()).toBe(204);

  const team = await panel(browser);
  await team.goto(`/admin/profiles/${id}`);
  await expect(team.getByText('Galería: 3 fotos')).toBeVisible();
  await expect(team.getByText('Galería: 2 fotos')).toBeVisible();
  await expect(team.getByText('Ya no está')).toHaveCount(1);
  await expect(team.getByText(/^Ha cambiado: la galería/)).toBeVisible();
  // The copy is private, and opens whole too.
  await team.getByRole('button', { name: 'Ver la foto 3 de 3 en grande' }).click();
  const viewer = team.getByRole('dialog');
  await expect(viewer.getByText('El patio')).toBeVisible();
  await expect
    .poll(() =>
      viewer.getByRole('img', { name: 'El patio' }).evaluate((one) => one.naturalWidth > 0),
    )
    .toBe(true);
  await team.keyboard.press('Escape');
  await expect(viewer).toHaveCount(0);

  const reason = 'En la segunda foto se lee el número de la casa.';
  await team.getByRole('radio', { name: 'Retirar fotos de la galería' }).click();
  await team.getByLabel('Motivo de la decisión').fill(reason);
  await team.getByRole('button', { name: 'Registrar decisión' }).click();
  await expect(team.getByText('Elige al menos una foto de la galería')).toBeVisible();
  const portal = team.getByRole('checkbox', { name: 'Foto 2 de 2. El portal de casa' });
  await portal.click();
  await expect(portal).toBeChecked();
  await expect.poll(() => audit(team)).toEqual([]);
  await team.getByRole('button', { name: 'Registrar decisión' }).click();
  await expect(team.getByText(/Fotos de la galería retiradas \(1\)/)).toBeVisible();
  await team.getByRole('button', { name: 'Sí, registrar' }).click();
  await expect(team.getByText('El equipo le retiró fotos de la galería')).toBeVisible();
  await expect(team.getByText('La ve cualquiera.')).toBeVisible();
  await expect(team.getByText('Galería: 1 foto', { exact: true })).toBeVisible();

  // Anyone still sees the profile, with the photo that is left.
  const shown = await (await visitor.request.get(`${API}/sitters/${id}`)).json();
  expect(shown.gallery.map((one) => one.caption)).toEqual(['El salón']);

  await page.goto('/account');
  await expect(
    page.getByRole('heading', { name: 'Hemos retirado fotos de tu galería' }),
  ).toBeVisible();
  await expect(page.getByText(reason)).toBeVisible();
  await expect.poll(() => audit(page)).toEqual([]);
  await page.getByRole('button', { name: 'Entendido' }).click();
  await expect(page.getByText(reason)).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('switch', { name: 'Perfil de cuidador activo' })).toBeVisible();
  await expect(page.getByText(reason)).toHaveCount(0);
  await visitor.close();
  await team.context().close();
});

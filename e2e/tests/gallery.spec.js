import { expect, test } from '@playwright/test';

import { API, audit, PICTURE, query, sitter } from './helpers.js';

const picture = (name) => ({ name, mimeType: 'image/png', buffer: PICTURE });

async function choose(page, button, files) {
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: button }).click();
  await (await chooser).setFiles(files);
}

const captions = async (page, id) => {
  const { gallery } = await (await page.request.get(`${API}/sitters/${id}`)).json();
  return gallery.map((one) => one.caption);
};

test('a sitter shows their home: several photos, in order, described and removed', async ({
  page,
}) => {
  const email = await sitter(page.request, 'Vera');
  const [{ id }] = await query('select id from "user" where email = $1', [email]);

  await page.goto('/sitter');
  await expect(page.getByText('Puedes añadir 8 fotos más.')).toBeVisible();
  await page.getByRole('button', { name: 'Añadir fotos de mi casa' }).click();
  await expect(page.getByText(/^Que no se vean el portal/)).toBeVisible();

  // One that is not a picture is named with its reason, and the others go up.
  await choose(page, 'Elegir fotos', [
    picture('salon.png'),
    { name: 'rota.png', mimeType: 'image/png', buffer: Buffer.from('not a picture') },
    picture('patio.png'),
  ]);
  await expect(page.getByText('Foto 2 de 2')).toBeVisible();
  await expect(page.getByText('rota.png')).toBeVisible();
  await expect(page.getByText(/^No podemos usar ese archivo/)).toBeVisible();
  await expect(page.getByText('salon.png')).toHaveCount(0);
  // Nothing would change by sending it again.
  await expect(page.getByRole('button', { name: 'Reintentar' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Ocultar esta lista' }).click();

  for (const [n, text] of [
    [1, 'El salón'],
    [2, 'El patio'],
  ]) {
    await page.getByLabel(`Qué se ve en la foto ${n} (opcional)`).fill(text);
    await page.getByRole('button', { name: 'Guardar descripción' }).click();
    await expect(page.getByRole('button', { name: 'Guardar descripción' })).toHaveCount(0);
  }
  await expect.poll(() => captions(page, id)).toEqual(['El salón', 'El patio']);

  // The first is the one seen most. With the keyboard, the focus stays with the photo that moved.
  await page.getByRole('button', { name: 'Antes: mover la foto 2' }).press('Enter');
  await expect.poll(() => captions(page, id)).toEqual(['El patio', 'El salón']);
  await expect(page.getByRole('button', { name: 'Después: mover la foto 1' })).toBeFocused();
  await expect.poll(() => audit(page)).toEqual([]);

  await page.getByRole('button', { name: 'Quitar la foto 1' }).click();
  await page.getByRole('button', { name: 'Sí, quitar la foto' }).click();
  await expect.poll(() => captions(page, id)).toEqual(['El salón']);
  await expect(page.getByText('Foto 1 de 1')).toBeVisible();

  // More than fit: the first ones go up and the rest are named.
  await choose(
    page,
    'Elegir fotos',
    Array.from({ length: 8 }, (_, n) => picture(`mas-${n + 1}.png`)),
  );
  await expect(page.getByText('Foto 8 de 8')).toBeVisible();
  await expect(page.getByText('mas-8.png')).toBeVisible();
  await expect(page.getByText(/^No cabe/)).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Elegir fotos' })).toHaveCount(0);

  // With room again, the one left out goes up without choosing it again.
  await page.getByRole('button', { name: 'Quitar la foto 8' }).click();
  await page.getByRole('button', { name: 'Sí, quitar la foto' }).click();
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByText('mas-8.png')).toHaveCount(0);
  await expect.poll(async () => (await captions(page, id)).length).toBe(8);
});

test('a connection that drops keeps what went up and sends the rest later', async ({ page }) => {
  await sitter(page.request, 'Vera');
  await page.goto('/gallery');
  let sent = 0;
  await page.route('**/v1/me/gallery', (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    sent += 1;
    return sent === 2 ? route.abort() : route.continue();
  });
  await choose(page, 'Elegir fotos', ['uno.png', 'dos.png', 'tres.png'].map(picture));
  await expect(page.getByText('Foto 2 de 2')).toBeVisible();
  await expect(page.getByText('dos.png')).toBeVisible();
  await expect(page.getByText('No hay conexión. Inténtalo de nuevo.')).toBeVisible();

  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByText('Foto 3 de 3')).toBeVisible();
  await expect(page.getByText('dos.png')).toHaveCount(0);
});

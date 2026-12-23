import { createHash } from 'node:crypto';
import { expect, test } from '@playwright/test';

import { API, audit, origin, PICTURE, query, sitter } from './helpers.js';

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
  isMobile,
}) => {
  const email = await sitter(page.request, 'Vera');
  const [{ id }] = await query('select id from "user" where email = $1', [email]);

  await page.goto('/sitter');
  if (isMobile) {
    // On a phone the offer has the card of the photos; on a desktop the menu beside it does (spec 024, D10).
    await expect(page.getByText('Puedes añadir 8 fotos más.')).toBeVisible();
    await page.getByRole('button', { name: 'Añadir fotos de mi casa' }).click();
  } else {
    await page.getByRole('navigation').getByText('Las fotos de tu casa', { exact: true }).click();
  }
  await expect(page.getByText(/^Que no se vean el portal/)).toBeVisible();

  // One that is not a picture is named with its reason, and the others go up.
  await choose(page, 'Elegir fotos', [
    picture('salon.png'),
    { name: 'rota.png', mimeType: 'image/png', buffer: Buffer.from('not a picture') },
    picture('patio.png'),
  ]);
  await expect(page.getByRole('button', { name: 'Foto 2 de 2' })).toBeVisible();
  await expect(page.getByText('rota.png')).toBeVisible();
  await expect(page.getByText(/^No podemos usar ese archivo/)).toBeVisible();
  await expect(page.getByText('salon.png')).toHaveCount(0);
  // Nothing would change by sending it again.
  await expect(page.getByRole('button', { name: 'Reintentar' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Ocultar esta lista' }).click();

  const tile = (name) => page.getByRole('button', { name, exact: true });
  const sheet = page.getByRole('dialog');
  await tile('Foto 1 de 2').click();
  await sheet.getByLabel('Qué se ve (opcional)').fill('El salón');
  await sheet.getByRole('button', { name: 'Guardar descripción' }).click();
  await expect(sheet.getByRole('button', { name: 'Guardar descripción' })).toHaveCount(0);
  await sheet.getByRole('button', { name: 'Cerrar' }).click();
  // Closing it does not lose what was written.
  await tile('Foto 2 de 2').click();
  await sheet.getByLabel('Qué se ve (opcional)').fill('El patio');
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  await expect.poll(() => captions(page, id)).toEqual(['El salón', 'El patio']);

  // The first is the one seen most. The sheet stays open while it moves, and with the keyboard the
  // focus goes back to the photo.
  await tile('Foto 2 de 2: El patio').press('Enter');
  await expect.poll(() => audit(page)).toEqual([]);
  await sheet.getByRole('button', { name: 'Antes' }).press('Enter');
  await expect(sheet.getByText('Foto 1 de 2')).toBeVisible();
  await expect.poll(() => captions(page, id)).toEqual(['El patio', 'El salón']);
  // While a change is being kept, the buttons wait.
  await expect(sheet.getByRole('button', { name: 'Después' })).toBeEnabled();
  await sheet.getByRole('button', { name: 'Después' }).press('Enter');
  await expect(sheet.getByText('Foto 2 de 2')).toBeVisible();
  await expect(sheet.getByRole('button', { name: 'Poner la primera' })).toBeEnabled();
  await sheet.getByRole('button', { name: 'Poner la primera' }).press('Enter');
  await expect(sheet.getByText('La que más se ve')).toBeVisible();
  await expect.poll(() => captions(page, id)).toEqual(['El patio', 'El salón']);
  await page.keyboard.press('Escape');
  await expect(tile('Foto 1 de 2: El patio')).toBeFocused();
  await expect.poll(() => audit(page)).toEqual([]);

  await tile('Foto 1 de 2: El patio').press('Enter');
  await sheet.getByRole('button', { name: 'Quitar' }).press('Enter');
  await sheet.getByRole('button', { name: 'Sí, quitar la foto' }).press('Enter');
  await expect.poll(() => captions(page, id)).toEqual(['El salón']);
  await expect(sheet).toHaveCount(0);
  await expect(tile('Foto 1 de 1: El salón')).toBeFocused();

  // More than fit: the first ones go up and the rest are named.
  await choose(
    page,
    'Elegir fotos',
    Array.from({ length: 8 }, (_, n) => picture(`mas-${n + 1}.png`)),
  );
  await expect(page.getByRole('button', { name: 'Foto 8 de 8' })).toBeVisible();
  await expect(page.getByText('mas-8.png')).toBeVisible();
  await expect(page.getByText(/^No cabe/)).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Elegir fotos' })).toHaveCount(0);

  // With room again, the one left out goes up without choosing it again.
  await tile('Foto 8 de 8').click();
  await sheet.getByRole('button', { name: 'Quitar' }).click();
  await sheet.getByRole('button', { name: 'Sí, quitar la foto' }).click();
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
  await expect(page.getByRole('button', { name: 'Foto 2 de 2' })).toBeVisible();
  await expect(page.getByText('dos.png')).toBeVisible();
  await expect(page.getByText('No hay conexión. Inténtalo de nuevo.')).toBeVisible();

  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByRole('button', { name: 'Foto 3 de 3' })).toBeVisible();
  await expect(page.getByText('dos.png')).toHaveCount(0);
});

/** As a phone with many megapixels takes it: too heavy to be sent, lying down, and with a note that says so. */
async function heavy(page) {
  const jpeg = await page.evaluate(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 3600;
    canvas.height = 2700;
    const pen = canvas.getContext('2d');
    const grain = pen.createImageData(canvas.width, canvas.height);
    for (let at = 0; at < grain.data.length; at += 1) {
      grain.data[at] = at % 4 === 3 ? 255 : Math.random() * 255;
    }
    pen.putImageData(grain, 0, 0);
    const blob = await new Promise((done) => canvas.toBlob(done, 'image/jpeg', 0.9));
    const reader = new FileReader();
    return new Promise((done) => {
      reader.onload = () => done(reader.result.split(',')[1]);
      reader.readAsDataURL(blob);
    });
  });
  const bytes = Buffer.from(jpeg, 'base64');
  // Exif with a single note: turn it a quarter to see it as it was taken.
  const turned = Buffer.from(
    'ffe100224578696600004d4d002a00000008000101120003000000010006000000000000',
    'hex',
  );
  return Buffer.concat([bytes.subarray(0, 2), turned, bytes.subarray(2)]);
}

test('a photo too heavy to be sent is made smaller in the browser, and is known if removed', async ({
  page,
}) => {
  const email = await sitter(page.request, 'Vera');
  const [{ id }] = await query('select id from "user" where email = $1', [email]);
  await page.goto('/gallery');
  const photo = { name: 'salon.jpg', mimeType: 'image/jpeg', buffer: await heavy(page) };
  expect(photo.buffer.length).toBeGreaterThan(5 * 1024 * 1024);

  await page.evaluate(() => {
    window.sent = [];
    const real = window.fetch;
    window.fetch = async (url, options) => {
      if (options?.method === 'POST' && options.body instanceof Blob) {
        const text = await options.body.text();
        window.sent.push({ size: options.body.size, exif: text.includes('Exif') });
      }
      return real(url, options);
    };
  });
  await choose(page, 'Elegir fotos', [photo, picture('patio.png')]);
  await expect(page.getByRole('button', { name: 'Foto 2 de 2' })).toBeVisible();
  const [large, small] = await page.evaluate(() => window.sent);
  expect(large.size).toBeLessThan(photo.buffer.length / 2);
  // What the phone wrote in it, like the place, does not leave the phone.
  expect(large.exif).toBe(false);
  // One that is light goes as it is.
  expect(small.size).toBe(PICTURE.length);
  const { photos } = await (await page.request.get(`${API}/me/gallery`)).json();
  // Standing, as it was taken.
  expect(photos[0]).toMatchObject({ width: 1200, height: 1600 });

  // As the team leaves it when it removes one.
  const file = await (await page.request.get(`${API.replace('/v1', '')}${photos[0].photo}`)).body();
  await query(
    `insert into removed_photo (user_id, photo_hash, reason, removed_by) values ($1, $2, 'No', 'leo')`,
    [id, createHash('sha256').update(file).digest('hex')],
  );
  await choose(page, 'Elegir fotos', [photo]);
  await expect(page.getByText(/retir/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Foto 2 de 2' })).toBeVisible();
});

test('a visitor sees the home of the sitter first and opens the photos at full size', async ({
  page,
  browser,
}) => {
  const email = await sitter(page.request, 'Vera');
  const [{ id }] = await query('select id from "user" where email = $1', [email]);

  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(`/sitters/${id}`);
  await expect(visitor.getByRole('heading', { name: 'Vera S.' })).toBeVisible();
  // Without a gallery there is no gap.
  await expect(visitor.getByRole('button', { name: /^Foto 1 de/ })).toHaveCount(0);

  for (let n = 0; n < 6; n += 1) {
    const added = await page.request.post(`${API}/me/gallery`, {
      headers: { origin, 'content-type': 'image/png' },
      data: PICTURE,
    });
    expect(added.status()).toBe(201);
  }
  const { photos } = await (await page.request.get(`${API}/me/gallery`)).json();
  const arranged = await page.request.put(`${API}/me/gallery`, {
    headers: { origin },
    data: photos.map((one, n) => ({ id: one.id, caption: n === 0 ? 'El patio' : null })),
  });
  expect(arranged.status()).toBe(204);

  // Already in what the server answers, for who has no scripts.
  expect(await (await visitor.request.get(`${origin}/sitters/${id}`)).text()).toContain('El patio');

  // With the photos: the first one does not wait for the code of the app (2.5 seconds with 4G).
  const plain = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
  await plain.goto(`/sitters/${id}`);
  const home = plain.getByRole('button', { name: 'El patio' }).locator('img');
  await expect(home).toBeVisible();
  await expect.poll(() => home.evaluate((one) => one.naturalWidth > 0)).toBe(true);
  await plain.context().close();

  const asked = [];
  visitor.on('request', (one) => {
    if (one.url().includes('/v1/photos/')) asked.push(one.url());
  });
  await visitor.reload();
  // At the top of the page, over the name, and with how many there are.
  const first = visitor.getByRole('button', { name: 'El patio. 1 de 6' });
  const above = (await first.boundingBox()).y;
  expect(above).toBeLessThan(
    (await visitor.getByRole('heading', { name: 'Vera S.' }).boundingBox()).y,
  );
  // A desktop has room for some more under it.
  const desktop = visitor.viewportSize().width >= 1024;
  const second = visitor.getByRole('button', { name: 'Foto 2 de 6 de Vera' });
  await expect(second).toBeVisible({ visible: desktop });
  await expect(visitor.getByRole('button', { name: /Y 1 más$/ })).toBeVisible({ visible: desktop });
  await expect.poll(() => audit(visitor)).toEqual([]);
  const large = () => photos.filter((one) => asked.some((url) => url.endsWith(one.photo))).length;
  // The page itself is light: only the small ones.
  expect(large()).toBe(0);
  // And a phone does not ask for those it does not show.
  const small = () => photos.filter((one) => asked.some((url) => url.endsWith(one.small))).length;
  if (!desktop) expect(small()).toBe(1);

  const opened = desktop ? second : first;
  await opened.press('Enter');
  const viewer = visitor.getByRole('dialog', { name: 'Fotos de la casa de Vera' });
  if (!desktop) {
    await expect(viewer.getByText('1 de 6')).toBeVisible();
    await visitor.keyboard.press('ArrowRight');
  }
  await expect(viewer.getByText('2 de 6')).toBeVisible();
  await expect(viewer.getByRole('img', { name: 'Foto 2 de 6 de Vera' })).toBeVisible();
  // The open one and the two beside it.
  await expect.poll(large).toBe(3);
  await expect.poll(() => audit(visitor)).toEqual([]);

  await visitor.keyboard.press('ArrowLeft');
  await expect(viewer.getByText('1 de 6')).toBeVisible();
  await expect(viewer.getByText('El patio')).toBeVisible();
  await expect(viewer.getByRole('button', { name: 'Foto anterior' })).toBeDisabled();
  // Two presses in a row: the second one comes while the first is still moving the photos.
  await viewer.getByRole('button', { name: 'Foto siguiente' }).click();
  await viewer.getByRole('button', { name: 'Foto siguiente' }).click();
  await expect(viewer.getByText('3 de 6')).toBeVisible();
  const third = viewer.getByRole('img', { name: 'Foto 3 de 6 de Vera' });
  await expect.poll(async () => Math.round((await third.boundingBox()).x)).toBe(0);

  await visitor.keyboard.press('Escape');
  await expect(viewer).toHaveCount(0);
  await expect(opened).toBeFocused();

  // With the finger or a trackpad, which drag the row itself.
  await opened.click();
  if (!desktop) await visitor.keyboard.press('ArrowRight');
  await expect(viewer.getByText('2 de 6')).toBeVisible();
  await viewer.getByRole('img', { name: 'Foto 2 de 6 de Vera' }).hover();
  await visitor.mouse.wheel(visitor.viewportSize().width, 0);
  await expect(viewer.getByText('3 de 6')).toBeVisible();
  await viewer.getByRole('button', { name: 'Cerrar las fotos' }).click();
  await expect(viewer).toHaveCount(0);
  await visitor.context().close();
});

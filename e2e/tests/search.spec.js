import { expect, test } from '@playwright/test';
import { API, audit, confirmationFor, origin, PICTURE, sitter } from './helpers.js';
import { unique } from './unique.js';

test('find a sitter nearby without an account', async ({ page, playwright }) => {
  const name = `Lola${unique()}`;
  const theirs = await playwright.request.newContext();
  await sitter(theirs, name);
  await theirs.dispose();

  // Who gets to know the postal code through an address: only our own search.
  const told = new Set();
  page.on('request', (request) => {
    const { origin, pathname, href } = new URL(request.url());
    const from = request.headers().referer ?? '';
    if (href.includes('46006') || from.includes('46006')) told.add(origin + pathname);
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Buscar cuidador' }).click();
  await expect(page.getByText('Escribe un código postal español, de 5 cifras')).toBeVisible();

  // One screen and one press: the results are there without writing anything again (spec 020).
  await page.getByLabel('Tu código postal').fill('46006');
  await page.getByRole('radio', { name: 'Paseos' }).click();
  await page.getByRole('button', { name: 'Buscar cuidador' }).click();
  await expect(page.getByRole('button', { name: /^46006 · Paseos/ })).toBeVisible();
  // A postal code is personal: it stays out of the address, and so of the history and the logs.
  expect(page.url()).toMatch(/\/search\?service=walks$/);
  expect([...told]).toEqual([`${API}/sitters`]);
  await page.getByRole('button', { name: `${name} S.` }).click();
  await expect(page.getByText('Vivo junto al parque')).toBeVisible();
  // With a single service the price shows once, next to the button to ask for a booking.
  await expect(page.getByText('9,50 €', { exact: true }).filter({ visible: true })).toHaveCount(1);

  // The address of a profile works on its own.
  await page.reload();
  await expect(page.getByText('Sábado y Domingo')).toBeVisible();
});

test('the results show the home and say what the price is for', async ({ page, playwright }) => {
  const [home, face] = [`Casa${unique()}`, `Cara${unique()}`];
  for (const name of [home, face]) {
    const theirs = await playwright.request.newContext();
    await sitter(theirs, name);
    if (name === home) {
      const added = await theirs.post(`${API}/me/gallery`, {
        headers: { origin, 'content-type': 'image/png' },
        data: PICTURE,
      });
      expect(added.ok()).toBe(true);
    }
    await theirs.dispose();
  }
  await page.route('https://tiles.openfreemap.org/**', (route) => route.fulfill({ status: 404 }));
  const card = (name) => page.getByRole('button', { name: `${name} S.` });
  const look = async (service) => {
    await page.goto('/');
    await page.getByLabel('Tu código postal').fill('46006');
    await page.getByRole('radio', { name: service }).click();
    await page.getByRole('button', { name: 'Buscar cuidador' }).click();
    await expect(card(home)).toBeVisible();
  };

  await look('Paseos');
  // The home and the face over it; without photos, the face alone and no gap.
  await expect(card(home).locator('img')).toHaveCount(2);
  await expect(card(face).locator('img')).toHaveCount(1);
  await expect(card(face)).toContainText(/9,50\s€\s*el paseo/);
  await expect(card(face)).not.toContainText('Desde');

  // Looking for anything, the lowest price says that it is only where they start.
  await page.getByRole('button', { name: /^46006 · Paseos/ }).click();
  await page.getByRole('radio', { name: 'Cualquier servicio' }).click();
  await page.getByRole('button', { name: 'Buscar', exact: true }).click();
  await expect(card(face)).toContainText(/Desde\s*9,50\s€\s*el paseo/);

  // Their page opens with the home and the price of the card, with its unit.
  await card(home).click();
  await expect(page.getByRole('button', { name: `Foto 1 de 1 de ${home}` })).toBeVisible();
  await expect(
    page.getByText('el paseo', { exact: true }).filter({ visible: true }).first(),
  ).toBeVisible();
  await expect.poll(() => audit(page)).toEqual([]);

  // A photo that does not load leaves the card with the face.
  await page.route(/\/v1\/photos\/.*-s\.webp/, (route) => route.fulfill({ status: 404 }));
  await look('Paseos');
  await expect(card(home).locator('img')).toHaveCount(1);
});

test('the results come in the order chosen', async ({ page, playwright }) => {
  for (const name of [`Orden${unique()}`, `Orden${unique()}`]) {
    const theirs = await playwright.request.newContext();
    await sitter(theirs, name);
    await theirs.dispose();
  }
  await page.route('https://tiles.openfreemap.org/**', (route) => route.fulfill({ status: 404 }));
  const searched = (sort) =>
    page.waitForResponse(
      (response) =>
        /\/v1\/sitters\?/.test(response.url()) &&
        new URL(response.url()).searchParams.get('sort') === sort,
    );
  // The cards show the first names in the order the search gave them. How they are ordered is tested in the API.
  const inOrder = async (response) => {
    const { sitters } = await response.json();
    // Only names that appear once: on a machine with the demo data there are several «Lucía M.».
    const all = sitters.map((one) => `${one.firstName} ${one.lastInitial}.`);
    const names = all.filter((name) => all.indexOf(name) === all.lastIndexOf(name)).slice(0, 3);
    expect(names.length).toBeGreaterThan(1);
    const cards = [];
    for (const name of names) {
      const card = page.getByRole('button', { name }).first();
      await expect(card).toBeVisible();
      cards.push(await card.elementHandle());
    }
    // The order of the page, which is the reading order: row by row on a desktop, where several
    // cards share a row and are still rising into place, so their heights say nothing.
    const following = await page.evaluate(
      (all) =>
        all.every(
          (one, index) =>
            index === 0 ||
            Boolean(all[index - 1].compareDocumentPosition(one) & Node.DOCUMENT_POSITION_FOLLOWING),
        ),
      cards,
    );
    expect(following).toBe(true);
  };

  await page.goto('/');
  await page.getByLabel('Tu código postal').fill('46006');
  await page.getByRole('radio', { name: 'Paseos' }).click();
  const recommended = searched('best');
  await page.getByRole('button', { name: 'Buscar cuidador' }).click();
  await inOrder(await recommended);

  for (const [choice, sort] of [
    ['Mejor valorados', 'rating'],
    ['Más cercanos', 'distance'],
  ]) {
    await page.getByRole('button', { name: /^46006 · Paseos/ }).click();
    const more = page.getByRole('button', { name: 'Más filtros' });
    if (await more.isVisible()) await more.click();
    await page.getByRole('radio', { name: choice }).click();
    const answer = searched(sort);
    await page.getByRole('button', { name: 'Buscar', exact: true }).click();
    await inOrder(await answer);
  }
});

test('before searching there is one column, and the map comes with the results', async ({
  page,
  playwright,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-web', 'a phone has one column always');
  const theirs = await playwright.request.newContext();
  await sitter(theirs, `Ancha${unique()}`);
  await theirs.dispose();
  await page.route('https://tiles.openfreemap.org/**', (route) => route.fulfill({ status: 404 }));

  for (const width of [1280, 1920, 2560]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/search');
    const field = page.getByLabel('Tu código postal');
    await expect(field).toBeVisible();
    await expect(async () => {
      const box = await field.boundingBox();
      expect(Math.abs(box.x + box.width / 2 - width / 2), `${width} px`).toBeLessThan(24);
    }).toPass();
  }
  await page.getByLabel('Tu código postal').fill('46006');
  await page.getByRole('button', { name: 'Buscar' }).click();
  await expect(page.locator('.maplibregl-map')).toBeVisible();
});

test('see the results on a map and go back to the list', async ({ page, playwright }, testInfo) => {
  const desktop = testInfo.project.name === 'desktop-web';
  const name = `Mapa${unique()}`;
  const theirs = await playwright.request.newContext();
  await sitter(theirs, name);
  await theirs.dispose();

  // The base map comes from a third party: the journey must not depend on it being up.
  await page.route('https://tiles.openfreemap.org/**', (route) =>
    route.request().url().endsWith('/positron')
      ? route.fulfill({
          json: {
            version: 8,
            sources: {},
            layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#eeeeee' } }],
          },
        })
      : route.fulfill({ status: 404, body: '' }),
  );
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  // MapLibre reports a worker that cannot start only in the console, and then draws nothing.
  page.on('console', (message) => {
    if (message.type() === 'error' && /worker/i.test(message.text())) errors.push(message.text());
  });

  await page.goto('/search');
  // On a desktop the layout settles right after the page loads, and that can drop what was typed.
  await expect(async () => {
    await page.getByLabel('Tu código postal').fill('46006');
    await page.getByRole('button', { name: 'Buscar' }).click();
    await expect(page.getByRole('button', { name: `${name} S.` })).toBeVisible({ timeout: 2000 });
  }).toPass();

  // A desktop shows the list and the map together; a phone switches between them.
  if (!desktop) await page.getByRole('radio', { name: 'Mapa' }).click();
  await expect(page.locator('.maplibregl-canvas')).toBeVisible();
  // Moving the map offers to search what is in view; touching nothing offers nothing.
  const here = page.getByRole('button', { name: 'Buscar en esta zona' });
  await expect(here).toHaveCount(0);
  const canvas = page.locator('.maplibregl-canvas');
  const box = await canvas.boundingBox();
  const middle = { x: box.x + box.width / 2, y: box.y + box.height / 3 };
  await page.mouse.move(middle.x, middle.y);
  await page.mouse.down();
  await page.mouse.move(middle.x + 40, middle.y + 10, { steps: 6 });
  await page.mouse.up();
  await expect(here).toBeVisible();
  await here.click();
  // The summary now speaks of the map and not of the postal code, and the sitter is still there.
  await expect(page.getByText(/Zona del mapa · Todo · \d+ km/)).toBeVisible();
  await expect(page.getByRole('button', { name: `${name} S.` })).toBeVisible();
  await expect(here).toHaveCount(0);
  // The card of the sitter over the map opens their page, like the list does.
  await page.getByRole('button', { name: `${name} S.` }).click();
  await expect(page.getByText('Vivo junto al parque')).toBeVisible();

  await page.goBack();
  if (!desktop) {
    await page.getByRole('radio', { name: 'Lista' }).click();
    await expect(page.locator('.maplibregl-canvas')).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

test('search and open a sitter with only the keyboard', async ({ page, playwright }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-web', 'a keyboard journey is for a desktop');
  const name = `Teclado${unique()}`;
  const theirs = await playwright.request.newContext();
  await sitter(theirs, name);
  await theirs.dispose();

  /** Presses Tab until what has focus is described by `label`, or fails after a few dozen tries. */
  const tabTo = async (label) => {
    for (let step = 0; step < 40; step++) {
      await page.keyboard.press('Tab');
      const now = await page.evaluate(() => {
        const element = document.activeElement;
        return element?.getAttribute('aria-label') ?? element?.textContent ?? '';
      });
      if (now.includes(label)) return;
    }
    throw new Error(`The keyboard never reached "${label}"`);
  };

  await page.goto('/search');
  await expect(page.getByLabel('Tu código postal')).toBeVisible();
  // The first stop is the way past the navigation, and it shows itself.
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Saltar al contenido' })).toBeVisible();
  await page.keyboard.press('Enter');

  // The layout settles right after the page loads, so the journey may need a second go.
  await expect(async () => {
    await tabTo('Tu código postal');
    await page.keyboard.type('46006');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: `${name} S.` })).toBeVisible({ timeout: 2000 });
  }).toPass();

  // A keyboard sees where it is: the focused card has a ring.
  await tabTo(`${name} S.`);
  await expect(page.getByRole('button', { name: `${name} S.` })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Vivo junto al parque')).toBeVisible();
  // ...and can get to the booking from the column beside the profile.
  await tabTo('Pedir reserva');
  await expect(page.getByRole('button', { name: 'Pedir reserva' }).first()).toBeFocused();
});

test('ask a sitter for a walk, and have it accepted', async ({
  page,
  playwright,
  isMobile,
}, testInfo) => {
  const name = `Rosa${unique()}`;
  const theirs = await playwright.request.newContext();
  await sitter(theirs, name, [1, 2, 3, 4, 5, 6, 7]);

  // The owner signs up through the API too; the screens for that have their own journey.
  const email = `e2e-owner-${unique()}@example.com`;
  const password = `clave-de-duena-${unique()}`;
  await page.request.post(`${API}/auth/sign-up/email`, {
    headers: { origin },
    data: { email, password, name: 'Nora', isAdult: true, acceptTerms: true },
  });
  await page.request.get(await confirmationFor(page.request, email), { maxRedirects: 0 });
  const mine = { headers: { origin } };
  await page.request.put(`${API}/me/profile`, {
    ...mine,
    data: {
      firstName: 'Nora',
      lastName: 'Gil',
      postalCode: '46006',
      city: 'Valencia',
      phone: null,
    },
  });
  await page.request.post(`${API}/me/pets`, {
    ...mine,
    data: { name: 'Kira', species: 'dog', size: 'medium', birthYear: null, notes: null },
  });

  await page.goto('/search');
  await page.getByRole('button', { name: `${name} S.` }).click();
  await page.getByRole('button', { name: 'Pedir reserva' }).click();
  const send = page.getByRole('button', { name: 'Enviar solicitud' });
  if (isMobile) {
    await send.click();
    await expect(page.getByText('Elige las fechas')).toBeVisible();
  } else {
    await expect(page.getByText('Elige los días', { exact: true })).toBeVisible();
    await expect(send).toBeDisabled();
  }
  // Next month, so that the day is ahead whenever this runs.
  await page.getByRole('button', { name: 'Mes siguiente' }).click();
  await page.getByRole('button', { name: /, 10 de / }).click();
  await expect(page.getByText('9,50 €').filter({ visible: true })).toBeVisible();
  await send.click();
  // On a desktop the list of bookings is beside it, with the same status.
  await expect(page.getByText('Pendiente', { exact: true }).first()).toBeVisible();
  const url = page.url();

  const list = await (await theirs.get(`${API}/me/bookings`)).json();
  await page.getByRole('button', { name: `Escribir a ${name}` }).click();
  await page.getByLabel('Escribe un mensaje').fill('¿A qué hora te viene bien?');
  await page.getByRole('button', { name: 'Enviar' }).click();
  await expect(page.getByText('¿A qué hora te viene bien?')).toBeVisible();
  // The answer shows up by itself, without reloading.
  const answered = await theirs.post(`${API}/me/bookings/${list.bookings[0].id}/messages`, {
    headers: { origin },
    data: { body: 'A las seis.' },
  });
  expect(answered.status()).toBe(201);
  await expect(page.getByText('A las seis.')).toBeVisible({ timeout: 10_000 });
  // On a desktop the whole booking is beside the conversation; on a phone it is one tap away.
  const beside = page.getByRole('button', { name: 'Ayuda con esta reserva' });
  if (testInfo.project.name === 'desktop-web') {
    await expect(beside).toBeVisible();
    await page.screenshot({ path: 'test-results/chat-desktop.png' });
  } else {
    await expect(beside).toHaveCount(0);
  }

  const accepted = await theirs.put(`${API}/me/bookings/${list.bookings[0].id}/status`, {
    headers: { origin },
    data: { status: 'accepted' },
  });
  expect(accepted.status()).toBe(204);
  await theirs.dispose();

  // The address in the emails works on its own.
  await page.goto(url);
  // Accepted, but only confirmed once it is paid.
  await expect(page.getByText('Pendiente de pago', { exact: true }).first()).toBeVisible();
  // Before paying: how much, that the money is held and what is given back on cancelling.
  await expect(
    page.getByText(/^El dinero queda retenido .* Si cancelas, te devolvemos todo/),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Pagar 9,50 €' }).click();
  // Where the money is, in a line; the whole of it, on tapping it.
  await page.getByRole('button', { name: /^9,50 €\s*Pago retenido$/ }).click();
  await expect(page.getByText('Pagado: 9,50 € retenidos')).toBeVisible();
  await expect(page.getByText('Confirmada', { exact: true }).first()).toBeVisible();

  // Cancelling says what happens to the money before it is done: the day is far ahead, so all of it.
  await page.getByRole('button', { name: 'Ayuda con esta reserva' }).click();
  await page.getByRole('button', { name: 'Cancelar reserva' }).click();
  await expect(page.getByText('Te devolvemos todo: 9,50 €.')).toBeVisible();
  await expect(page.getByText(/Hasta el .* \(incluido\) te devolveríamos lo mismo/)).toBeVisible();
  await page.getByRole('button', { name: 'Sí, cancelar' }).click();
  await expect(page.getByText('Cancelada', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Cancelada por el dueño')).toBeVisible();
  await expect(page.getByText('Reserva cancelada: te hemos devuelto 9,50 €.')).toBeVisible();
});

test('when the sitter cancels, the owner is told and can look for another', async ({
  page,
  playwright,
}) => {
  const name = `Lola${unique()}`;
  const theirs = await playwright.request.newContext();
  await sitter(theirs, name, [1, 2, 3, 4, 5, 6, 7]);
  const email = `e2e-owner-${unique()}@example.com`;
  const password = `clave-de-duena-${unique()}`;
  await page.request.post(`${API}/auth/sign-up/email`, {
    headers: { origin },
    data: { email, password, name: 'Nora', isAdult: true, acceptTerms: true },
  });
  await page.request.get(await confirmationFor(page.request, email), { maxRedirects: 0 });
  const mine = { headers: { origin } };
  await page.request.put(`${API}/me/profile`, {
    ...mine,
    data: {
      firstName: 'Nora',
      lastName: 'Gil',
      postalCode: '46006',
      city: 'Valencia',
      phone: null,
    },
  });
  const dog = (
    await (
      await page.request.post(`${API}/me/pets`, {
        ...mine,
        data: { name: 'Kira', species: 'dog', size: 'medium', birthYear: null, notes: null },
      })
    ).json()
  ).id;
  const found = await (
    await page.request.get(`${API}/sitters`, { params: { postalCode: '46006', radiusKm: 50 } })
  ).json();
  const day = new Date(Date.now() + 20 * 86_400_000).toISOString().slice(0, 10);
  const asked = await page.request.post(`${API}/me/bookings`, {
    ...mine,
    data: {
      sitterId: found.sitters.find((one) => one.firstName === name).id,
      service: 'walks',
      from: day,
      to: day,
      petIds: [dog],
      message: null,
    },
  });
  const { id } = await asked.json();
  for (const status of ['accepted', 'cancelled']) {
    const done = await theirs.put(`${API}/me/bookings/${id}/status`, {
      headers: { origin },
      data: { status },
    });
    expect(done.status()).toBe(204);
  }
  await theirs.dispose();

  // The people who could take the days arrive a moment later. «Buscar otro cuidador» must not move when
  // they do: a press while it jumps lands on a card or on nothing.
  await page.route(/\/substitutes/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });
  await page.goto(`/bookings/${id}`);
  await expect(page.getByText('Cancelada por el cuidador')).toBeVisible();
  const findAnother = page.getByRole('button', { name: 'Buscar otro cuidador' });
  await expect(findAnother).toBeVisible();
  const before = await findAnother.boundingBox();
  // Each one is read with everything its card shows: who, where, how much and against what was agreed.
  await expect(
    page.getByRole('button', { name: /\w\. .*Valencia.*€.*(Mismo|más|menos)/ }).first(),
  ).toBeVisible();
  await page.unroute(/\/substitutes/);
  const after = await findAnother.boundingBox();
  expect(Math.round(after.y)).toBe(Math.round(before.y));
  // The search runs by itself with their own postal code and what they were looking for, and the form
  // folds into a summary of it: the request shows that nothing was lost on the way.
  const lookedFor = page.waitForRequest(
    (request) => /\/sitters\?/.test(request.url()) && /service=walks/.test(request.url()),
    { timeout: 8000 },
  );
  await page.getByRole('button', { name: 'Buscar otro cuidador' }).click();
  expect((await lookedFor).url()).toContain('pet=dog');
  await expect(page.getByRole('button', { name: /46006 · Paseos/ })).toBeVisible();
});

test('the administration panel is not there for anyone else', async ({ page }) => {
  const email = `e2e-plain-${unique()}@example.com`;
  const password = `clave-de-persona-${unique()}`;
  await page.request.post(`${API}/auth/sign-up/email`, {
    headers: { origin },
    data: { email, password, name: 'Nora', isAdult: true, acceptTerms: true },
  });
  await page.request.get(await confirmationFor(page.request, email), { maxRedirects: 0 });
  const api = await page.request.get(`${API}/admin/session`);
  expect(api.status()).toBe(404);

  // The screen sends them home without saying that there is a panel, on a phone or a desktop.
  await page.goto('/admin');
  await expect(page).not.toHaveURL(/\/admin/);
  await expect(page.getByText(/administración|ordenador/i)).toHaveCount(0);
});

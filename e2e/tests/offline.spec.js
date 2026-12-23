// Spec 033: what happens when the connection fails.
import { expect, test } from '@playwright/test';

import { API, audit, origin, owner, query, sitter } from './helpers.js';
import { answered } from './reviews.js';

const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];
const api = (url) => url.host === new URL(API).host;

/** Leaving the tab and coming back: it is when the session is asked for again. */
const comeBack = (page) =>
  page.evaluate(() => {
    for (const value of ['hidden', 'visible']) {
      Object.defineProperty(document, 'visibilityState', { value, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    }
  });

/** Better Auth does not ask twice within five seconds. */
const askedAgain = async (page) => {
  const asked = page.waitForRequest((request) => request.url().includes('/get-session'));
  await page.waitForTimeout(5500);
  await comeBack(page);
  await asked;
};

for (const { path, label, who } of [
  { path: '/pet', label: 'Nombre', who: 'owner' },
  { path: '/profile', label: 'Nombre', who: 'owner' },
  { path: '/sitter', label: 'Sobre ti', who: 'sitter' },
]) {
  test(`what was being written in ${path} is still there when the connection fails`, async ({
    page,
  }) => {
    if (who === 'owner') await owner(page.request);
    else await sitter(page.request, 'Vera', EVERY_DAY);
    await page.goto(path);
    const box = page.getByLabel(label, { exact: true }).filter({ visible: true });
    await expect(box).toBeVisible();
    await box.fill('Escrito a medias, sin guardar todavía');

    await page.route(api, (route) => route.abort());
    await askedAgain(page);
    // Its retries are over, if there were any.
    await page.waitForTimeout(2000);
    await expect(box).toHaveValue('Escrito a medias, sin guardar todavía');
    await expect(page.getByText('No podemos cargar tu cuenta')).toHaveCount(0);

    // Trying to save says that something is wrong and leaves it all as it was.
    await page.getByRole('button', { name: /^Guardar/ }).click();
    await expect(page.getByRole('alert').filter({ visible: true }).first()).toBeVisible();
    await expect(box).toHaveValue('Escrito a medias, sin guardar todavía');

    await page.unrouteAll();
    await askedAgain(page);
    await expect(box).toHaveValue('Escrito a medias, sin guardar todavía');
  });
}

test('a session closed somewhere else shows nothing private any more', async ({ page }) => {
  const email = await owner(page.request);
  await page.goto('/profile');
  await expect(page.getByLabel('Nombre', { exact: true }).filter({ visible: true })).toBeVisible();
  await query('delete from session where user_id = (select id from "user" where email = $1)', [
    email,
  ]);
  await askedAgain(page);
  await expect(page).toHaveURL(/\/sign-in/);
});

test('a screen that cannot load keeps its name, and loads when tried again', async ({
  page,
  playwright,
  isMobile,
}) => {
  const theirs = await playwright.request.newContext();
  const { id, sitterId } = await answered(page.request, theirs);
  await theirs.dispose();
  // The session is still known: what cannot be read is the rest.
  const off = (url) => api(url) && !url.pathname.includes('/auth/');
  for (const [path, name] of [
    [`/bookings/${id}`, isMobile ? 'Reserva' : 'Mis reservas'],
    [`/chat?booking=${id}`, 'Chat'],
    [`/book?sitter=${sitterId}`, 'Pedir reserva'],
    ['/profile', 'Editar perfil'],
    ['/pet', 'Añadir mascota'],
  ]) {
    await page.route(off, (route) => route.abort());
    await page.goto(path);
    const alert = page.getByRole('alert').filter({ hasText: 'No hay conexión' });
    await expect(alert.filter({ visible: true })).toBeVisible();
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
    await expect(page.getByText('No podemos cargar tu cuenta')).toHaveCount(0);
    await page.unrouteAll();
    await page.getByRole('button', { name: 'Reintentar' }).click();
    await expect(alert).toHaveCount(0);
  }
});

test('the reviews of a sitter say it when they cannot load', async ({ page, playwright }) => {
  const theirs = await playwright.request.newContext();
  const { sitterId } = await answered(page.request, theirs);
  await theirs.dispose();
  await page.route(
    (url) => api(url) && url.pathname.endsWith('/reviews'),
    (route) => route.abort(),
  );
  await page.goto(`/sitters/${sitterId}`);
  await expect(page.getByText('Valoraciones', { exact: true })).toBeVisible();
  const alert = page.getByRole('alert').filter({ hasText: 'No hay conexión' });
  await expect(alert).toBeVisible();
  await expect.poll(() => audit(page)).toEqual([]);
  await page.unrouteAll();
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(alert).toHaveCount(0);
  await expect(page.getByText('Respuesta de Vera')).toBeVisible();
});

/** Holds the answer about the account, so that the screen stays loading until it is let go. */
const holdAccount = async (page) => {
  let letGo;
  const held = new Promise((resolve) => {
    letGo = resolve;
  });
  await page.route(
    (url) => api(url) && url.pathname.endsWith('/v1/me'),
    async (route) => {
      await held;
      await route.continue();
    },
  );
  return letGo;
};

test('going back while a screen loads leads to the same place as once loaded', async ({ page }) => {
  await sitter(page.request, 'Vera', EVERY_DAY);
  for (const [path, place] of [
    ['/sitter', /\/account$/],
    ['/pets', /\/account$/],
    ['/pet', /\/pets$/],
    ['/gallery?from=account', /\/account$/],
  ]) {
    const letGo = await holdAccount(page);
    // The page answers to clicks once it asks for the account; before that it is only its picture.
    const asked = page.waitForRequest((request) => request.url().endsWith('/v1/me'));
    await page.goto(path);
    await asked;
    await page
      .getByRole('button', { name: /^Volver/ })
      .filter({ visible: true })
      .click();
    await expect(page).toHaveURL(place);
    letGo();
    await page.unrouteAll({ behavior: 'wait' });
  }
});

test('a session that ends while the account loads leads to signing in', async ({ page }) => {
  const email = await owner(page.request);
  const letGo = await holdAccount(page);
  const asked = page.waitForRequest((request) => request.url().endsWith('/v1/me'));
  await page.goto('/account');
  await asked;
  await query('delete from session where user_id = (select id from "user" where email = $1)', [
    email,
  ]);
  letGo();
  await expect(page.getByRole('heading', { name: 'Hola de nuevo' })).toBeVisible();
});

const PARTS = ['payment', 'dispute', 'review'];

/** Cuts the reading of those parts of a booking; what was cut is written down as it is asked. */
const cutParts = async (page, id, parts) => {
  const cut = new Set();
  await page.route(
    (url) => api(url) && parts.some((part) => url.pathname.endsWith(`/${id}/${part}`)),
    (route) => {
      cut.add(route.request().url().split('/').at(-1));
      return route.abort();
    },
  );
  return cut;
};

const day = (days) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

const become = (id, status, days) =>
  query('update booking set status = $2, from_date = $3, to_date = $3 where id = $1', [
    id,
    status,
    day(days),
  ]);

const notice = (page) =>
  page.getByRole('alert').filter({ hasText: 'No hemos podido cargar' }).filter({ visible: true });

test('a booking says which of its parts did not load, and tries them again', async ({
  page,
  playwright,
}) => {
  const theirs = await playwright.request.newContext();
  const { id } = await answered(page.request, theirs);
  await theirs.dispose();

  // The care is over: it has the three of them.
  await cutParts(page, id, PARTS);
  await page.goto(`/bookings/${id}`);
  await expect(notice(page)).toHaveCount(1);
  await expect(notice(page)).toContainText(
    'No hemos podido cargar el pago, la ayuda con esta reserva y la valoración. Inténtalo de nuevo.',
  );
  // The rest of the booking is there.
  await expect(page.getByText('Vera S.').filter({ visible: true }).first()).toBeVisible();
  await expect.poll(() => audit(page)).toEqual([]);
  await page.unrouteAll();
  await notice(page).getByRole('button', { name: 'Reintentar' }).click();
  await expect(notice(page)).toHaveCount(0);

  // Accepted and not paid yet: paying is what there is to do, and the only thing it can have.
  await query('delete from payment where booking_id = $1', [id]);
  await become(id, 'accepted', 3);
  await cutParts(page, id, PARTS);
  await page.goto(`/bookings/${id}`);
  await expect(notice(page)).toContainText('No hemos podido cargar el pago. Inténtalo de nuevo.');
  await page.unrouteAll();
  await notice(page).getByRole('button', { name: 'Reintentar' }).click();
  await expect(
    page.getByRole('button', { name: /^Pagar/ }).filter({ visible: true }),
  ).toBeVisible();
  await expect(notice(page)).toHaveCount(0);
});

test('a booking not accepted does not speak of what it cannot have', async ({
  page,
  playwright,
}) => {
  const theirs = await playwright.request.newContext();
  const { id } = await answered(page.request, theirs);
  await theirs.dispose();
  await query('delete from payment where booking_id = $1', [id]);
  for (const status of ['requested', 'declined']) {
    await become(id, status, 3);
    const cut = await cutParts(page, id, PARTS);
    await page.goto(`/bookings/${id}`);
    await expect(page.getByText('Vera S.').filter({ visible: true }).first()).toBeVisible();
    await expect.poll(() => [...cut].sort()).toEqual([...PARTS].sort());
    // Time for a notice to show up, if there was one.
    await page.waitForTimeout(500);
    await expect(notice(page)).toHaveCount(0);
    await page.unrouteAll();
  }
});

test('a sitter knows when their payouts did not load', async ({ page }) => {
  await sitter(page.request, 'Vera', EVERY_DAY);
  await page.route(
    (url) => api(url) && url.pathname.endsWith('/payouts'),
    (route) => route.abort(),
  );
  await page.goto('/account');
  const alert = page.getByRole('alert').filter({ hasText: 'No hemos podido cargar tus cobros' });
  await expect(alert).toBeVisible();
  await page.unrouteAll();
  await alert.getByRole('button', { name: 'Reintentar' }).click();
  await expect(alert).toHaveCount(0);
});

test('closing the session says it when it could not, and closes it when tried again', async ({
  page,
  isMobile,
}) => {
  // The longest menu on a small phone: its last line is far from the top.
  await sitter(page.request, 'Vera', EVERY_DAY);
  if (isMobile) await page.setViewportSize({ width: 360, height: 560 });
  await page.goto('/account');
  const out = page.getByRole('button', { name: 'Cerrar sesión' }).filter({ visible: true });
  const cors = {
    'access-control-allow-origin': origin,
    'access-control-allow-credentials': 'true',
  };
  for (const [answer, says] of [
    [(route) => route.abort(), 'No hay conexión. Inténtalo de nuevo.'],
    [
      (route) => route.fulfill({ status: 500, headers: cors, json: {} }),
      'Algo ha fallado. Inténtalo de nuevo.',
    ],
  ]) {
    await page.route((url) => url.pathname.endsWith('/sign-out'), answer);
    await out.click();
    await expect(page.getByRole('alert').filter({ hasText: says })).toBeInViewport();
    await expect(out).toBeVisible();
    await page.unrouteAll();
  }
  await out.click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto('/account');
  await expect(page.getByRole('heading', { name: 'Hola de nuevo' })).toBeVisible();
});

test('cancelling a booking says it next to the button when it could not', async ({
  page,
  playwright,
}) => {
  const theirs = await playwright.request.newContext();
  const { id } = await answered(page.request, theirs);
  await theirs.dispose();
  await query('delete from payment where booking_id = $1', [id]);
  await become(id, 'accepted', 3);
  await page.goto(`/bookings/${id}`);
  await page.getByRole('button', { name: 'Ayuda con esta reserva' }).click();

  const alert = page.getByRole('alert').filter({ hasText: 'No hay conexión' });
  for (const name of ['Cancelar reserva', 'Sí, cancelar']) {
    const button = page.getByRole('button', { name });
    await page.route(api, (route) => route.abort());
    await button.click();
    await expect(alert).toHaveCount(1);
    await expect(alert).toBeInViewport({ ratio: 1 });
    // Still there, to try again.
    await expect(button).toBeInViewport();
    await page.unrouteAll();
    await button.click();
    await expect(alert).toHaveCount(0);
  }
  await expect(page.getByText('Cancelada').filter({ visible: true }).first()).toBeVisible();
});

for (const { form, who, open, press } of [
  { form: 'a pet', who: 'owner', open: '/pet?id=', press: 'Guardar mascota' },
  { form: 'a pet to delete', who: 'owner', open: '/pet?id=', press: 'Sí, borrar' },
  { form: 'the profile', who: 'owner', open: '/profile', press: 'Guardar' },
  { form: 'the offer', who: 'sitter', open: '/sitter', press: 'Guardar mi oferta' },
  { form: 'a booking', who: 'owner', open: '/book?sitter=', press: 'Enviar solicitud' },
  { form: 'the account', who: 'owner', open: '/data', press: 'Borrar definitivamente' },
  { form: 'a new account', who: 'nobody', open: '/sign-up', press: 'Crear cuenta' },
])
  test(`${form}: what could not be sent is said next to the button`, async ({
    page,
    playwright,
    isMobile,
  }) => {
    // A small phone, where the top of a form is far from its button.
    if (isMobile) await page.setViewportSize({ width: 360, height: 640 });
    if (who === 'sitter') await sitter(page.request, 'Vera', EVERY_DAY);
    if (who === 'owner') await owner(page.request);
    let path = open;
    if (open.startsWith('/pet')) {
      path += (await (await page.request.get(`${API}/me/pets`)).json()).pets[0].id;
    }
    if (open.startsWith('/book')) {
      const theirs = await playwright.request.newContext();
      const email = await sitter(theirs, 'Vera', EVERY_DAY);
      await theirs.dispose();
      path += (await query('select id from "user" where email = $1', [email]))[0].id;
    }
    await page.goto(path);
    if (open.startsWith('/book')) {
      await page.getByRole('button', { name: 'Mes siguiente' }).click();
      await page.getByRole('button', { name: /, 10 de / }).click();
      await page.getByRole('button', { name: /, 12 de / }).click();
      const kira = page.getByRole('checkbox', { name: 'Kira' });
      if (!(await kira.isChecked())) await kira.click();
    }
    if (open === '/data') {
      await page.getByRole('button', { name: 'Borrar mi cuenta' }).click();
      await page.getByLabel('Contraseña', { exact: true }).fill('una-clave-larga-93');
    }
    if (open === '/sign-up') {
      await page.getByRole('textbox', { name: 'Nombre' }).fill('Ana');
      await page.getByRole('textbox', { name: 'Correo electrónico' }).fill('ana@example.com');
      await page.getByLabel('Contraseña', { exact: true }).fill('una-clave-larga-93');
      for (const box of await page.getByRole('checkbox').all()) await box.click();
    }
    if (press === 'Sí, borrar') await page.getByRole('button', { name: 'Borrar mascota' }).click();
    const button = page.getByRole('button', { name: press, exact: true }).filter({ visible: true });
    await expect(button).toBeEnabled();
    await page.route(api, (route) =>
      ['GET', 'OPTIONS'].includes(route.request().method()) ? route.continue() : route.abort(),
    );
    await button.click();
    const alert = page.getByRole('alert').filter({ hasText: 'No hay conexión', visible: true });
    await expect(alert).toHaveCount(1);
    await expect(alert).toBeInViewport({ ratio: 1 });
    await expect(button).toBeInViewport();
    const [said, pressed] = [await alert.boundingBox(), await button.boundingBox()];
    // On a small phone «Cancelar» is between them in the form of a pet.
    expect(pressed.y - said.y - said.height).toBeLessThan(100);
  });

test('the free sitters after a cancellation say it when they do not load, and are tried again', async ({
  page,
  playwright,
}) => {
  const theirs = await playwright.request.newContext();
  const { id } = await answered(page.request, theirs);
  await query('delete from payment where booking_id = $1', [id]);
  await query(
    "update booking set status = 'accepted', from_date = current_date + 5, to_date = current_date + 5 where id = $1",
    [id],
  );
  const cancelled = await theirs.put(`${API}/me/bookings/${id}/status`, {
    headers: { origin },
    data: { status: 'cancelled' },
  });
  expect(cancelled.status()).toBe(204);
  await theirs.dispose();
  const lost = (url) => url.pathname.endsWith('/substitutes');
  await page.route(lost, (route) => route.abort());
  await page.goto(`/bookings/${id}`);
  const notice = page.getByRole('alert').filter({ hasText: 'los cuidadores libres' });
  await expect(notice).toBeVisible();
  // Looking for another one by hand is still there.
  await expect(page.getByRole('button', { name: 'Buscar otro cuidador' })).toBeVisible();
  await page.unroute(lost);
  await notice.getByRole('button', { name: 'Reintentar' }).click();
  await expect(notice).toHaveCount(0);
  await expect(page.getByText(/Pueden cubrir las mismas fechas|no hay nadie libre/)).toBeVisible();
  await expect.poll(() => audit(page)).toEqual([]);
});

test('asking a sitter who is no longer there says so, and leads to another one', async ({
  page,
  playwright,
}) => {
  const theirs = await playwright.request.newContext();
  const { sitterId } = await answered(page.request, theirs);
  await theirs.dispose();
  await page.goto(`/sitters/${sitterId}`);
  // They stop being a sitter while their page is being read.
  await query('update profile set sitter_enabled = false where user_id = $1', [sitterId]);
  await page.getByRole('button', { name: 'Pedir reserva' }).filter({ visible: true }).click();
  await expect(page.getByText('Ese perfil ya no está disponible')).toBeVisible();
  await expect(page.getByText(/errors\./)).toHaveCount(0);
  await expect.poll(() => audit(page)).toEqual([]);
  await page.getByRole('button', { name: 'Buscar otro cuidador' }).click();
  await expect(page).toHaveURL(/\/search/);
});

test('a conversation that is not there does not look as if it were loading', async ({ page }) => {
  await owner(page.request);
  await page.goto('/chat?booking=nadie');
  await expect(page.getByRole('alert').filter({ hasText: 'Algo ha fallado' })).toBeVisible();
  await expect(page.getByRole('progressbar')).toHaveCount(0);
});

test('asking for a booking before the session is known leads where it should', async ({
  page,
  playwright,
}) => {
  const theirs = await playwright.request.newContext();
  const { sitterId } = await answered(page.request, theirs);
  await theirs.dispose();
  const ask = page.getByRole('button', { name: 'Pedir reserva' }).filter({ visible: true });
  const slowly = async () => {
    let answer;
    const held = new Promise((resolve) => {
      answer = resolve;
    });
    await page.route(/\/get-session/, async (route) => {
      await held;
      await route.continue();
    });
    const asked = page.waitForRequest(/\/get-session/);
    await page.goto(`/sitters/${sitterId}`);
    await asked;
    return answer;
  };
  const known = await slowly();
  await ask.click();
  // Still here, and it shows that it heard.
  await expect(ask).toHaveAttribute('aria-busy', 'true');
  await expect(page).toHaveURL(new RegExp(`/sitters/${sitterId}`));
  known();
  await expect(page).toHaveURL(/\/book\?sitter=/);

  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await page.context().clearCookies();
  const nobody = await slowly();
  await ask.click();
  nobody();
  await expect(page).toHaveURL(/\/sign-in\?next=/);
});

test('an old answer that arrives late does not bring back a cancelled booking', async ({
  page,
  playwright,
}) => {
  const theirs = await playwright.request.newContext();
  const { id } = await answered(page.request, theirs);
  await theirs.dispose();
  await query('delete from payment where booking_id = $1', [id]);
  await become(id, 'accepted', 3);
  await page.goto(`/bookings/${id}`);
  const chat = page.getByRole('button', { name: /^Escribir a/ }).filter({ visible: true });
  await chat.click();
  await expect(page).toHaveURL(/\/chat/);

  // Back from the conversation the booking and the list are read again, and those answers take their time.
  let letGo;
  const held = new Promise((resolve) => {
    letGo = resolve;
  });
  let slow = true;
  let read = 0;
  const waiting = [];
  const reading = (url) => api(url) && /\/me\/bookings(\/[\w-]+)?$/.test(url.pathname);
  await page.route(reading, (route) => {
    if (!slow) return route.continue();
    const late = route.fetch().then(async (response) => {
      read += 1;
      await held;
      await route.fulfill({ response });
    });
    waiting.push(late);
    return late;
  });
  await page.getByRole('button', { name: 'Volver' }).filter({ visible: true }).click();
  await expect(page).toHaveURL(new RegExp(`/bookings/${id}`));
  await expect.poll(() => read).toBeGreaterThan(0);
  await expect.poll(() => read === waiting.length).toBe(true);
  slow = false;

  await page
    .getByRole('button', { name: 'Ayuda con esta reserva' })
    .filter({ visible: true })
    .click();
  for (const name of ['Cancelar reserva', 'Sí, cancelar'])
    await page.getByRole('button', { name }).filter({ visible: true }).click();
  const said = page
    .getByRole('heading', { name: 'Cancelada por el dueño' })
    .filter({ visible: true });
  await expect(said).toBeVisible();
  letGo();
  await Promise.all(waiting);
  await page.waitForTimeout(300);
  await expect(said).toBeVisible();
  await expect(page.getByText('Aceptada').filter({ visible: true })).toHaveCount(0);
});

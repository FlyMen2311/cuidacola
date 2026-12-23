import { expect, test } from '@playwright/test';

import { audit, MAIL, PICTURE } from './helpers.js';
import { unique } from './unique.js';

// A page can look right and still be broken: no journey may leave an uncaught error behind.
let pageErrors;
test.beforeEach(({ page }) => {
  pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
});
test.afterEach(() => {
  expect(pageErrors).toEqual([]);
});

async function linkSentTo(request, email, subject) {
  let link;
  await expect
    .poll(async () => {
      const found = await request.get(`${MAIL}/search`, {
        params: { query: `to:${email} subject:"${subject}"` },
      });
      const [message] = (await found.json()).messages;
      if (!message) return undefined;
      const body = await (await request.get(`${MAIL}/message/${message.ID}`)).json();
      link = body.Text.match(/https?:\/\/\S+/)?.[0];
      return link;
    })
    .toBeTruthy();
  return link;
}

// On a phone each part of the account has a back button; on a desktop its menu is beside every part
// (spec 023), so there is nothing to go back to.
const backToAccount = (page, isMobile) =>
  isMobile ? page.getByRole('button', { name: 'Volver' }).click() : Promise.resolve();

test('sign up, confirm the email, and sign in again', async ({ page, request, isMobile }) => {
  // The whole life of an account in one go: it takes close to the usual 30 seconds on its own.
  test.slow();
  const email = `e2e-${unique()}@example.com`;
  const password = `clave-de-prueba-${unique()}`;

  await page.goto('/');
  // The page must arrive styled and in the right language.
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await expect(page.locator('body')).toHaveCSS('margin-top', '0px');
  await expect(page.getByRole('button', { name: 'Buscar cuidador' })).toHaveCSS(
    'background-color',
    'rgb(31, 111, 84)',
  );
  // Drawings get their colours, and the themed background reaches the screen.
  await expect(page.locator('[fill="undefined"], [stroke="undefined"]')).toHaveCount(0);
  await expect(page.getByTestId('screen')).toHaveCSS('background-color', 'rgb(31, 111, 84)');
  await page.getByRole('link', { name: 'Entrar' }).click();
  await page.getByRole('button', { name: 'Crear una cuenta' }).click();

  await page.getByRole('textbox', { name: 'Tu nombre' }).fill('Ana');
  await page.getByRole('textbox', { name: 'Correo electrónico' }).fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(
    page.getByText('Tienes que ser mayor de 18 años').filter({ visible: true }),
  ).toBeVisible();

  await page.getByRole('checkbox', { name: /mayor de 18/ }).click();
  await page.getByRole('checkbox', { name: /términos/ }).click();
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.getByRole('heading', { name: 'Revisa tu correo' })).toBeVisible();

  // A new account completes its profile before anything else.
  await page.goto(await linkSentTo(request, email, 'Confirma tu correo'));
  await expect(page.getByText('Hola, Ana').filter({ visible: true })).toBeVisible();
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(
    page.getByText('Este campo es obligatorio').filter({ visible: true }).first(),
  ).toBeVisible();

  await page.getByRole('textbox', { name: 'Apellidos' }).fill('García');
  await page.getByRole('textbox', { name: 'Código postal' }).fill('46006');
  await page.getByRole('textbox', { name: 'Municipio' }).fill('Valencia');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('Ana García').filter({ visible: true })).toBeVisible();
  await expect(page.getByText('46006 Valencia').filter({ visible: true })).toBeVisible();
  await expect.poll(() => audit(page)).toEqual([]);

  const sitter = page.getByRole('switch', { name: 'Perfil de cuidador activo' });
  await page.getByRole('button', { name: 'Quiero ser cuidador' }).click();
  // What is offered is the next thing to fill in.
  await expect(page).toHaveURL(/\/sitter$/);
  await backToAccount(page, isMobile);
  await expect(sitter).toBeChecked();

  // The photo is changed with the rest of the profile, where it says how the others see me.
  await page.getByRole('link', { name: 'Añadir mi foto' }).click();
  // On a desktop the card is beside the form, where the name and the town have a line each (spec 024, D6).
  const main = page.getByRole('main');
  if (isMobile) await expect(main.getByText('Ana G. · Valencia')).toBeVisible();
  else {
    await expect(main.getByText('Ana G.', { exact: true })).toBeVisible();
    await expect(main.getByText('Valencia', { exact: true })).toBeVisible();
  }
  await page.getByRole('textbox', { name: 'Municipio' }).fill('Torrent');

  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Añadir foto' }).click();
  const served = page.waitForResponse(/\/v1\/photos\//);
  await (await chooser).setFiles({ name: 'ana.png', mimeType: 'image/png', buffer: PICTURE });
  expect((await served).headers()['content-type']).toBe('image/webp');
  await expect(page.getByRole('button', { name: 'Cambiar foto' })).toBeVisible();
  await page.getByRole('button', { name: 'Quitar foto' }).click();
  await expect(page.getByRole('button', { name: 'Añadir foto' })).toBeVisible();
  await expect.poll(() => audit(page)).toEqual([]);
  // Changing the photo does not lose what was being written.
  await expect(page.getByRole('textbox', { name: 'Municipio' })).toHaveValue('Torrent');
  await backToAccount(page, isMobile);
  await expect(page.getByText('46006 Valencia').filter({ visible: true })).toBeVisible();

  await page.getByRole('link', { name: 'Completar mi oferta' }).click();
  await page.getByRole('button', { name: 'Guardar mi oferta' }).click();
  await expect(
    page.getByText('Activa al menos un servicio').filter({ visible: true }),
  ).toBeVisible();
  await page
    .getByRole('textbox', { name: 'Sobre ti' })
    .fill('Tengo un patio grande y paso las tardes en casa.');
  // Only what is offered asks for a price, and switching it off and on keeps what was typed.
  const boarding = page.getByRole('switch', { name: 'Alojamiento' });
  await expect(page.getByRole('textbox', { name: 'Precio por noche' })).toHaveCount(0);
  await boarding.focus();
  await page.keyboard.press('Space');
  await expect(page.getByText('Activa al menos un servicio').filter({ visible: true })).toHaveCount(
    0,
  );
  await page.getByRole('button', { name: 'Guardar mi oferta' }).click();
  await expect(
    page.getByText('Escribe un precio entre 1 y 500 €').filter({ visible: true }),
  ).toBeVisible();
  await page.getByRole('textbox', { name: 'Precio por noche' }).fill('18');
  await boarding.click();
  await expect(page.getByRole('textbox', { name: 'Precio por noche' })).toHaveCount(0);
  await boarding.click();
  await expect(page.getByRole('textbox', { name: 'Precio por noche' })).toHaveValue('18');
  await boarding.click();
  await page.getByRole('switch', { name: 'Paseos' }).click();
  await page.getByRole('textbox', { name: 'Precio por paseo' }).fill('9,50');
  await expect.poll(() => audit(page)).toEqual([]);
  await page.getByRole('checkbox', { name: 'Perros' }).click();
  await page.getByRole('checkbox', { name: 'Medianos' }).click();
  await page.getByRole('checkbox', { name: 'Sábado' }).focus();
  await page.keyboard.press('Space');
  await expect(page.getByRole('checkbox', { name: 'Sábado' })).toBeChecked();
  await page.getByRole('button', { name: 'Guardar mi oferta' }).click();
  await expect(page.getByRole('link', { name: /^Editar mi oferta\s*Desde 9,50 €$/ })).toBeVisible();
  await page.getByRole('link', { name: /^Editar mi oferta/ }).click();
  // What was off is saved without a price.
  await expect(page.getByRole('switch', { name: 'Paseos' })).toBeChecked();
  await expect(boarding).not.toBeChecked();
  await backToAccount(page, isMobile);
  await page.getByRole('link', { name: /^Las fotos de tu casa\s*0 de 8$/ }).click();
  await expect(page.getByRole('button', { name: 'Elegir fotos' })).toBeVisible();
  await backToAccount(page, isMobile);
  await expect(sitter).toBeChecked();
  await expect.poll(() => audit(page)).toEqual([]);

  await page.getByRole('link', { name: 'Mis mascotas' }).click();
  await page.getByRole('button', { name: 'Añadir mascota' }).click();
  await page.getByRole('button', { name: 'Guardar mascota' }).click();
  await expect(page.getByText('Elige qué es').filter({ visible: true })).toBeVisible();
  await page.getByRole('textbox', { name: 'Nombre' }).fill('Toby');
  await page.getByRole('radio', { name: 'Perro' }).click();
  await page.getByRole('radio', { name: 'Mediano' }).click();
  await page.getByRole('button', { name: 'Guardar mascota' }).click();
  const petChooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Añadir foto' }).click();
  await (await petChooser).setFiles({ name: 'toby.png', mimeType: 'image/png', buffer: PICTURE });
  await expect(page.getByRole('button', { name: 'Quitar foto' })).toBeVisible();
  await page.getByRole('button', { name: 'Guardar mascota' }).click();
  await expect(page.getByText('Perro · Mediano').filter({ visible: true })).toBeVisible();
  await page.getByRole('button', { name: 'Toby' }).click();
  await page.getByRole('button', { name: 'Borrar mascota' }).click();
  await page.getByRole('button', { name: 'Sí, borrar' }).click();
  await expect(page.getByText('Aún no tienes mascotas').filter({ visible: true })).toBeVisible();
  await page.goto('/account');

  // The session and the choice survive a reload.
  await page.reload();
  await expect(sitter).toBeChecked();

  await page.getByRole('link', { name: 'Editar perfil' }).click();
  await page.getByRole('textbox', { name: 'Municipio' }).fill('Paterna');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('46006 Paterna').filter({ visible: true })).toBeVisible();

  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await page.goto('/account');
  await expect(page.getByRole('heading', { name: 'Hola de nuevo' })).toBeVisible();

  await page.getByRole('textbox', { name: 'Correo electrónico' }).fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByText('46006 Paterna').filter({ visible: true })).toBeVisible();
});

test('recover a forgotten password', async ({ page, request }) => {
  const email = `e2e-reset-${unique()}@example.com`;
  const password = `clave-nueva-${unique()}`;
  const created = await request.post('http://localhost:3000/v1/auth/sign-up/email', {
    headers: { origin: 'http://localhost:8080' },
    data: { email, password: `${password}-vieja`, name: 'Eva', isAdult: true, acceptTerms: true },
  });
  expect(created.ok()).toBe(true);
  await page.goto(await linkSentTo(request, email, 'Confirma tu correo'));

  await page.context().clearCookies();
  await page.goto('/forgot-password');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByRole('button', { name: 'Enviar enlace' }).click();
  await expect(page.getByText(/recibirás un enlace/).filter({ visible: true })).toBeVisible();

  await page.goto(await linkSentTo(request, email, 'Cambia tu contraseña'));
  await page.getByLabel('Contraseña nueva', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Guardar' }).click();
  await page.getByRole('button', { name: 'Ir a entrar' }).click();

  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByText('Hola, Eva')).toBeVisible();
});

test('links with parameters load cleanly', async ({ page }) => {
  await page.goto('/sign-in?expired=1');
  await expect(page.getByText('El enlace ha caducado')).toBeVisible();
  await page.goto('/reset-password');
  await expect(page.getByRole('button', { name: /enlace/i })).toBeVisible();
});

test('someone who wants to look after pets starts with that mode on', async ({ page, request }) => {
  const email = `e2e-sitter-${unique()}@example.com`;
  await page.goto('/');
  await page.getByRole('link', { name: /^Hazte cuidador/ }).click();
  await page.getByLabel('Tu nombre').fill('Leo');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(`clave-de-cuidador-${unique()}`);
  await page.getByRole('checkbox', { name: /mayor de 18/ }).click();
  await page.getByRole('checkbox', { name: /términos/ }).click();
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.getByRole('heading', { name: 'Revisa tu correo' })).toBeVisible();

  await page.goto(await linkSentTo(request, email, 'Confirma tu correo'));
  await expect(page.getByRole('radio', { name: 'Quiero cuidar' })).toBeChecked();
  await page.getByLabel('Apellidos').fill('Ruiz');
  await page.getByLabel('Código postal').fill('28004');
  await page.getByLabel('Municipio').fill('Madrid');
  await page.getByRole('button', { name: 'Guardar' }).click();
  // Someone who came to care goes on to fill in what they offer.
  await expect(page).toHaveURL(/\/sitter/);
  await page.goto('/account');
  await expect(page.getByRole('switch', { name: 'Perfil de cuidador activo' })).toBeChecked();
});

test('download my data and delete the account', async ({ page, request }) => {
  const email = `e2e-delete-${unique()}@example.com`;
  const password = `clave-para-borrar-${unique()}`;
  const created = await request.post('http://localhost:3000/v1/auth/sign-up/email', {
    headers: { origin: 'http://localhost:8080' },
    data: {
      email,
      password,
      name: 'Noa',
      isAdult: true,
      acceptTerms: true,
      callbackURL: 'http://localhost:8080/account',
    },
  });
  expect(created.ok()).toBe(true);
  await page.goto(await linkSentTo(request, email, 'Confirma tu correo'));
  await page.getByLabel('Apellidos').fill('Vega');
  await page.getByLabel('Código postal').fill('41001');
  await page.getByLabel('Municipio').fill('Sevilla');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await page.getByRole('link', { name: 'Mis datos' }).click();

  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Descargar mis datos' }).click();
  const file = await downloading;
  const content = await (await file.createReadStream()).toArray();
  expect(JSON.parse(Buffer.concat(content).toString()).account.email).toBe(email);

  await page.getByRole('button', { name: 'Borrar mi cuenta' }).click();
  await page.getByLabel('Contraseña', { exact: true }).fill('no-es-esta-clave');
  await page.getByRole('button', { name: 'Borrar definitivamente' }).click();
  await expect(page.getByText('Correo o contraseña incorrectos')).toBeVisible();

  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Borrar definitivamente' }).click();
  await expect(page.getByRole('heading', { name: 'Cuenta borrada' })).toBeVisible();
  // Nothing to go back to (spec 024, D13): the way on is the start or a new account.
  // The arrow at the top also said «Volver al inicio»: only the button stays.
  const home = { name: 'Volver al inicio', exact: true };
  await expect
    .poll(
      async () =>
        (await page.getByRole('button', home).count()) +
        (await page.getByRole('link', home).count()),
    )
    .toBe(1);
  await expect(page.getByRole('link', { name: 'Crear otra cuenta' })).toHaveAttribute(
    'href',
    '/sign-up',
  );

  await page.goto('/account');
  await expect(page.getByRole('heading', { name: 'Hola de nuevo' })).toBeVisible();
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByText('Correo o contraseña incorrectos')).toBeVisible();
});

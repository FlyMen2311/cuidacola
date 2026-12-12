import { expect, test } from '@playwright/test';

import { unique } from './unique.js';

const MAIL = 'http://localhost:8025/api/v1';
// A tiny real picture, two pixels a side.
const PICTURE = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAEklEQVQImWM40eZ1os2LAUIBAC6mBmFrE0fVAAAAAElFTkSuQmCC',
  'base64',
);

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

test('sign up, confirm the email, and sign in again', async ({ page, request }, testInfo) => {
  const email = `e2e-${unique()}@example.com`;
  const password = `clave-de-prueba-${unique()}`;

  await page.goto('/');
  // The page must arrive styled and in the right language.
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await expect(page.locator('body')).toHaveCSS('margin-top', '0px');
  await expect(page.getByRole('button', { name: 'Busco cuidador' })).toHaveCSS(
    'background-color',
    'rgb(31, 111, 84)',
  );
  // Drawings get their colours, and the themed background reaches the screen.
  await expect(page.locator('[fill="undefined"], [stroke="undefined"]')).toHaveCount(0);
  // A phone gets the green welcome; from tablet width up the screen is cream (`md:bg-cream`).
  const green = testInfo.project.name === 'mobile-web';
  await expect(page.getByTestId('screen')).toHaveCSS(
    'background-color',
    green ? 'rgb(31, 111, 84)' : 'rgb(251, 247, 242)',
  );
  await page.getByRole('button', { name: 'Entrar o crear cuenta' }).click();

  await page.getByLabel('Tu nombre').fill('Ana');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.getByText('Tienes que ser mayor de 18 años')).toBeVisible();

  await page.getByRole('checkbox', { name: /mayor de 18/ }).click();
  await page.getByRole('checkbox', { name: /términos/ }).click();
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.getByRole('heading', { name: 'Revisa tu correo' })).toBeVisible();

  // A new account completes its profile before anything else.
  await page.goto(await linkSentTo(request, email, 'Confirma tu correo'));
  await expect(page.getByText('Hola, Ana')).toBeVisible();
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('Este campo es obligatorio').first()).toBeVisible();

  await page.getByLabel('Apellidos').fill('García');
  await page.getByLabel('Código postal').fill('46006');
  await page.getByLabel('Municipio').fill('Valencia');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('Ana G. · Valencia')).toBeVisible();

  const sitter = page.getByRole('switch', { name: 'Perfil de cuidador activo' });
  await page.getByRole('button', { name: 'Quiero ser cuidador' }).click();
  await expect(sitter).toBeChecked();

  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Añadir foto' }).click();
  const served = page.waitForResponse(/\/v1\/photos\//);
  await (await chooser).setFiles({ name: 'ana.png', mimeType: 'image/png', buffer: PICTURE });
  expect((await served).headers()['content-type']).toBe('image/webp');
  await expect(page.getByRole('button', { name: 'Cambiar foto' })).toBeVisible();
  await page.getByRole('button', { name: 'Quitar foto' }).click();
  await expect(page.getByRole('button', { name: 'Añadir foto' })).toBeVisible();

  await page.getByRole('button', { name: 'Completar mi oferta' }).click();
  await page.getByRole('button', { name: 'Guardar mi oferta' }).click();
  await expect(page.getByText('Pon precio al menos a un servicio')).toBeVisible();
  await page.getByLabel('Sobre ti').fill('Tengo un patio grande y paso las tardes en casa.');
  await page.getByLabel('Alojamiento, por noche').fill('18');
  await page.getByLabel('Paseo').fill('9,50');
  await page.getByRole('checkbox', { name: 'Perros' }).click();
  await page.getByRole('checkbox', { name: 'Medianos' }).click();
  await page.getByRole('checkbox', { name: 'Sábado' }).click();
  await page.getByRole('button', { name: 'Guardar mi oferta' }).click();
  await expect(page.getByText('9,50 €')).toBeVisible();

  await page.getByRole('button', { name: 'Mis mascotas' }).click();
  await page.getByRole('button', { name: 'Añadir mascota' }).click();
  await page.getByRole('button', { name: 'Guardar mascota' }).click();
  await expect(page.getByText('Elige qué es')).toBeVisible();
  await page.getByLabel('Nombre').fill('Toby');
  await page.getByRole('radio', { name: 'Perro' }).click();
  await page.getByRole('radio', { name: 'Mediano' }).click();
  await page.getByRole('button', { name: 'Guardar mascota' }).click();
  const petChooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Añadir foto' }).click();
  await (await petChooser).setFiles({ name: 'toby.png', mimeType: 'image/png', buffer: PICTURE });
  await expect(page.getByRole('button', { name: 'Quitar foto' })).toBeVisible();
  await page.getByRole('button', { name: 'Guardar mascota' }).click();
  await expect(page.getByText('Perro · Mediano')).toBeVisible();
  await page.getByRole('button', { name: 'Toby' }).click();
  await page.getByRole('button', { name: 'Borrar mascota' }).click();
  await page.getByRole('button', { name: 'Sí, borrar' }).click();
  await expect(page.getByText('Aún no tienes mascotas')).toBeVisible();
  await page.goto('/account');

  // The session and the choice survive a reload.
  await page.reload();
  await expect(sitter).toBeChecked();

  await page.getByRole('button', { name: 'Editar perfil' }).click();
  await page.getByLabel('Municipio').fill('Paterna');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('Ana G. · Paterna')).toBeVisible();

  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await page.goto('/account');
  await expect(page.getByRole('heading', { name: 'Hola de nuevo' })).toBeVisible();

  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByText('Ana G. · Paterna')).toBeVisible();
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
  await page.getByRole('button', { name: 'Quiero ser cuidador' }).click();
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
  await page.getByRole('button', { name: 'Mis datos' }).click();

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

  await page.goto('/account');
  await expect(page.getByRole('heading', { name: 'Hola de nuevo' })).toBeVisible();
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByText('Correo o contraseña incorrectos')).toBeVisible();
});

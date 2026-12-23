// Spec 037: after signing up, someone whose email does not arrive, or who mistyped it, can go on.
import { expect, test } from '@playwright/test';

import { audit, MAIL, query, sitter } from './helpers.js';
import { unique } from './unique.js';

const PASSWORD = 'clave-del-correo-que-no-llega';

const address = () => `e2e-mail-${unique()}@example.com`;
const button = (page, name) => page.getByRole('button', { name }).filter({ visible: true });
const checkYourMail = (page) => page.getByRole('heading', { name: 'Revisa tu correo' });

async function signUp(page, email, next = '') {
  await page.goto(`/sign-up${next}`);
  await page.getByLabel('Tu nombre').fill('Lola');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(PASSWORD);
  await page.getByRole('checkbox', { name: 'Soy mayor de 18 años' }).click();
  await page.getByRole('checkbox', { name: /Acepto los términos/ }).click();
  await button(page, 'Crear cuenta').click();
  await expect(checkYourMail(page)).toBeVisible();
}

/** The links sent to an address, newest first, once there are `count`. */
async function links(request, email, count) {
  let found = [];
  await expect
    .poll(async () => {
      const answer = await request.get(`${MAIL}/search`, { params: { query: `to:${email}` } });
      found = (await answer.json()).messages;
      return found.length;
    })
    .toBe(count);
  return Promise.all(
    found.map(async ({ ID }) => {
      const { Text } = await (await request.get(`${MAIL}/message/${ID}`)).json();
      return Text.match(/https?:\/\/\S+/)[0];
    }),
  );
}

for (const [which, index] of [
  ['the new link', 0],
  ['the first link', 1],
]) {
  test(`the email can be sent again, and ${which} goes on to the booking`, async ({
    page,
    playwright,
  }) => {
    const theirs = await playwright.request.newContext();
    const [{ id }] = await query('select id from "user" where email = $1', [
      await sitter(theirs, 'Vera'),
    ]);
    const email = address();
    await signUp(page, email, `?next=${encodeURIComponent(`/book?sitter=${id}`)}`);

    await expect(page.getByText(/carpeta de spam/)).toBeVisible();
    await expect.poll(() => audit(page)).toEqual([]);
    await button(page, 'Enviar otra vez').click();
    await expect(page.getByRole('status').getByText('Te lo hemos enviado otra vez.')).toBeVisible();
    await expect(button(page, /^Enviar otra vez en \d+ s$/)).toBeDisabled();

    await page.goto((await links(theirs, email, 2))[index]);
    await page.getByLabel('Apellidos').fill('Gil');
    await page.getByLabel('Código postal').fill('46006');
    await page.getByLabel('Municipio').fill('Valencia');
    await button(page, 'Guardar').click();
    await expect(page).toHaveURL(new RegExp(`/book\\?sitter=${id}`));
  });
}

test('it waits a minute before it can be sent once more', async ({ page }) => {
  await page.clock.install();
  await signUp(page, address());
  await button(page, 'Enviar otra vez').click();
  await expect(button(page, /^Enviar otra vez en \d+ s$/)).toBeDisabled();
  await page.clock.fastForward(61_000);
  await expect(button(page, /^Enviar otra vez$/)).toBeEnabled();
});

test('without a connection it says so, and can be tried again', async ({ page }) => {
  await signUp(page, address());
  await page.route('**/auth/send-verification-email', (route) => route.abort());
  await button(page, 'Enviar otra vez').click();
  await expect(page.getByRole('alert')).toHaveText('No hay conexión. Inténtalo de nuevo.');
  await page.unroute('**/auth/send-verification-email');
  await button(page, /^Enviar otra vez$/).click();
  await expect(page.getByText('Te lo hemos enviado otra vez.')).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('a mistyped address is corrected without filling in the rest again', async ({
  page,
  request,
}) => {
  await signUp(page, address());
  await button(page, 'Corregir el correo').click();

  const field = page.getByLabel('Correo electrónico');
  await expect(field).toBeFocused();
  await expect(page.getByLabel('Tu nombre')).toHaveValue('Lola');
  await expect(page.getByRole('checkbox', { name: 'Soy mayor de 18 años' })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: /Acepto los términos/ })).toBeChecked();
  const password = page.getByLabel('Contraseña', { exact: true });
  await expect(password).toHaveValue('');

  const right = address();
  await field.fill(right);
  await password.fill(PASSWORD);
  await button(page, 'Crear cuenta').click();
  await expect(checkYourMail(page)).toBeVisible();
  await expect(page.getByText(right).filter({ visible: true })).toBeVisible();
  await links(request, right, 1);
});

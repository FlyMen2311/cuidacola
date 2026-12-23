// Spec 038: whoever forgets their password can ask for the link again, and goes on to where they were going.
import { expect, test } from '@playwright/test';

import { API, audit, confirmationFor, MAIL, origin, query, sitter } from './helpers.js';
import { unique } from './unique.js';

const OLD = 'clave-que-se-olvida-2026';
const NEW = 'clave-que-se-recuerda-2026';

const button = (page, name) => page.getByRole('button', { name }).filter({ visible: true });
const field = (page, name) => page.getByLabel(name, { exact: true }).filter({ visible: true });
const says = (page, text) => page.getByText(text).filter({ visible: true });
const USED = 'Este enlace ha caducado o ya se ha usado.';

/** A confirmed account, whose session stays out of the page. */
async function account(request) {
  const email = `e2e-forgot-${unique()}@example.com`;
  const created = await request.post(`${API}/auth/sign-up/email`, {
    headers: { origin },
    data: { email, password: OLD, name: 'Eva', isAdult: true, acceptTerms: true },
  });
  expect(created.ok()).toBe(true);
  await request.get(await confirmationFor(request, email), { maxRedirects: 0 });
  return email;
}

/** The links to change the password sent to an address, newest first, once there are `count`. */
async function links(request, email, count) {
  let found = [];
  await expect
    .poll(async () => {
      const answer = await request.get(`${MAIL}/search`, { params: { query: `to:${email}` } });
      found = (await answer.json()).messages.filter((one) => /contraseña/.test(one.Subject));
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

async function ask(page, email) {
  await expect(page.getByRole('heading', { name: 'Recupera tu contraseña' })).toBeVisible();
  await field(page, 'Correo electrónico').fill(email);
  await button(page, 'Enviar enlace').click();
  await expect(says(page, email)).toBeVisible();
}

async function choose(page) {
  await field(page, 'Contraseña nueva').fill(NEW);
  await button(page, 'Guardar').click();
}

test('the link can be asked for again, saying the same whoever has the address', async ({
  page,
  request,
}) => {
  for (const [email, sent] of [
    [await account(request), 2],
    [`e2e-nobody-${unique()}@example.com`, 0],
  ]) {
    await page.goto('/forgot-password');
    await ask(page, email);
    await expect(says(page, /Si hay una cuenta con el correo/)).toBeVisible();
    await expect(says(page, /carpeta de spam/)).toBeVisible();
    await expect.poll(() => audit(page)).toEqual([]);
    await button(page, 'Enviar otra vez').click();
    await expect(
      page.getByRole('status').getByText('Si hay una cuenta, te llegará otro enlace.'),
    ).toBeVisible();
    await expect(button(page, /^Enviar otra vez en \d+ s$/)).toBeDisabled();
    await links(request, email, sent);
    expect(page.url()).not.toContain('example.com');
  }
});

test('a mistyped address goes back to its field, as it was written', async ({ page }) => {
  const wrong = `e2e-nobody-${unique()}@example.com`;
  await page.goto('/forgot-password');
  await ask(page, wrong);
  await button(page, 'Corregir el correo').click();
  await expect(field(page, 'Correo electrónico')).toBeFocused();
  await expect(field(page, 'Correo electrónico')).toHaveValue(wrong);
});

test('a link used in the meantime says so, and leads to another one', async ({ page, request }) => {
  const email = await account(request);
  await page.goto('/forgot-password');
  await ask(page, email);
  const [link] = await links(request, email, 1);
  const late = await page.context().newPage();
  await late.goto(link);
  await page.goto(link);
  await choose(page);
  await expect(says(page, 'Contraseña cambiada. Ya puedes entrar.')).toBeVisible();

  await choose(late);
  await expect(late.getByRole('alert').filter({ visible: true })).toHaveText(USED);
  await button(late, 'Pedir otro enlace').click();
  await expect(late).toHaveURL(/\/forgot-password/);
});

test('with the new password they go on to the booking they were asking for', async ({
  page,
  request,
  playwright,
}) => {
  const theirs = await playwright.request.newContext();
  const [{ id }] = await query('select id from "user" where email = $1', [
    await sitter(theirs, 'Vera'),
  ]);
  const email = await account(request);
  await page.goto(`/sign-in?next=${encodeURIComponent(`/book?sitter=${id}`)}`);
  await button(page, 'He olvidado mi contraseña').click();
  await ask(page, email);
  const [link] = await links(request, email, 1);

  // The link is opened twice: the second time it is of no use, and asking for another keeps the way too.
  await page.goto(link);
  await choose(page);
  await expect(says(page, 'Contraseña cambiada. Ya puedes entrar.')).toBeVisible();
  await page.goto(link);
  await expect(says(page, USED)).toBeVisible();
  await button(page, 'Pedir otro enlace').click();
  await button(page, 'Ir a entrar').click();
  // Both screens have a field with this name: without waiting, the one that is leaving is filled in.
  await expect(page.getByRole('heading', { name: 'Hola de nuevo' })).toBeVisible();

  await field(page, 'Correo electrónico').fill(email);
  await field(page, 'Contraseña').fill(NEW);
  await button(page, 'Entrar').click();
  // Without a profile yet, it is asked for on the way (spec 036).
  await field(page, 'Apellidos').fill('Gil');
  await field(page, 'Código postal').fill('46006');
  await field(page, 'Municipio').fill('Valencia');
  await button(page, 'Guardar').click();
  await expect(page).toHaveURL(new RegExp(`/book\\?sitter=${id}`));
});

test('a way back that leaves the app is not followed', async ({ page, request }) => {
  const email = await account(request);
  await page.goto(`/forgot-password?next=${encodeURIComponent('//evil.example')}`);
  await ask(page, email);
  const [link] = await links(request, email, 1);
  expect(decodeURIComponent(decodeURIComponent(link))).not.toContain('evil.example');
});

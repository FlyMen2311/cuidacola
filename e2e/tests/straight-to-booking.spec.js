// Spec 036: who presses «Pedir reserva» without having signed in does not lose the sitter they chose.
import { expect, test } from '@playwright/test';

import { API, confirmationFor, origin, owner, query, sitter } from './helpers.js';
import { unique } from './unique.js';

const PASSWORD = 'clave-de-la-reserva-que-sigue';

/** An account whose password is known, with its profile and a pet when `ready`. */
async function account(request, ready) {
  const email = `e2e-straight-${unique()}@example.com`;
  const created = await request.post(`${API}/auth/sign-up/email`, {
    headers: { origin },
    data: { email, password: PASSWORD, name: 'Nora', isAdult: true, acceptTerms: true },
  });
  expect(created.ok()).toBe(true);
  await request.get(await confirmationFor(request, email), { maxRedirects: 0 });
  if (!ready) return email;
  const mine = { headers: { origin } };
  await request.put(`${API}/me/profile`, {
    ...mine,
    data: {
      firstName: 'Nora',
      lastName: 'Gil',
      postalCode: '46006',
      city: 'Valencia',
      phone: null,
    },
  });
  await request.post(`${API}/me/pets`, {
    ...mine,
    data: { name: 'Kira', species: 'dog', size: 'medium', birthYear: null, notes: null },
  });
  return email;
}

/** A sitter to be found, by its id. */
async function found(request) {
  const [one] = await query('select id from "user" where email = $1', [
    await sitter(request, 'Vera'),
  ]);
  return one.id;
}

const asking = (page) => page.getByRole('heading', { name: 'Reservar con Vera', level: 1 });

async function signIn(page, email) {
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
}

async function completeProfile(page) {
  await page.getByLabel('Apellidos').fill('Gil');
  await page.getByLabel('Código postal').fill('46006');
  await page.getByLabel('Municipio').fill('Valencia');
  await page.getByRole('button', { name: 'Guardar' }).click();
}

test('signing in goes on to the booking, and back to the sitter', async ({ page, playwright }) => {
  const theirs = await playwright.request.newContext();
  const vera = await found(theirs);
  const mine = await playwright.request.newContext();
  const email = await account(mine, true);

  await page.goto(`/sitters/${vera}`);
  await page.getByRole('button', { name: 'Pedir reserva' }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/sign-in\?/);
  await signIn(page, email);
  await expect(asking(page)).toBeVisible();
  await page.getByRole('button', { name: 'Volver' }).filter({ visible: true }).click();
  await expect(page).toHaveURL(new RegExp(`/sitters/${vera}$`));
});

test('a new account goes on with the same sitter, through its profile and first pet', async ({
  page,
  playwright,
  request,
}) => {
  test.slow();
  const theirs = await playwright.request.newContext();
  const vera = await found(theirs);
  const email = `e2e-straight-${unique()}@example.com`;

  await page.goto(`/sitters/${vera}`);
  await page.getByRole('button', { name: 'Pedir reserva' }).filter({ visible: true }).click();
  await page.getByRole('button', { name: 'Crear una cuenta' }).click();
  await page.getByLabel('Tu nombre').fill('Nora');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(PASSWORD);
  await page.getByRole('checkbox', { name: /mayor de 18/ }).click();
  await page.getByRole('checkbox', { name: /términos/ }).click();
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.getByRole('heading', { name: 'Revisa tu correo' })).toBeVisible();

  await page.goto(await confirmationFor(request, email));
  await completeProfile(page);
  await expect(page).toHaveURL(/\/book\?/);

  // Without a pet there is nobody to look after: it is added, and the booking goes on.
  await page.getByRole('button', { name: 'Añadir mascota' }).filter({ visible: true }).click();
  await page.getByLabel('Nombre').fill('Kira');
  await page.getByRole('radio', { name: 'Perro' }).click();
  await page.getByRole('radio', { name: /^Mediano/ }).click();
  await page.getByRole('button', { name: 'Guardar mascota' }).click();
  // Seen without scrolling: whoever has just saved is at the top.
  const goOn = page.getByRole('button', { name: 'Seguir con la reserva' });
  await expect(goOn).toBeInViewport();
  await goOn.click();
  await expect(asking(page)).toBeVisible();
  await expect(page.getByText('Kira').filter({ visible: true }).first()).toBeVisible();
  // Nothing is asked for them (FR-002).
  const [asked] = await query('select count(*)::int as n from booking where sitter_id = $1', [
    vera,
  ]);
  expect(asked.n).toBe(0);
});

test('a sitter who asks for themselves goes to their own page', async ({ page }) => {
  const vera = await found(page.request);
  await page.goto(`/book?sitter=${vera}`);
  await expect(page).toHaveURL(new RegExp(`/sitters/${vera}$`));
});

test('a link of another site is not followed after signing in', async ({ page, playwright }) => {
  const mine = await playwright.request.newContext();
  const email = await account(mine, true);
  await page.goto('/sign-in?next=https%3A%2F%2Fexample.com%2F');
  await signIn(page, email);
  await expect(page).toHaveURL(/localhost:8080\/(account|profile)/);

  // Nor by the email of a new account. Better Auth only checks it outside of its test mode, so it is asked for here.
  const away = await mine.post(`${API}/auth/sign-up/email`, {
    headers: { origin },
    data: {
      email: `e2e-straight-${unique()}@example.com`,
      password: PASSWORD,
      name: 'Ana',
      isAdult: true,
      acceptTerms: true,
      callbackURL: 'https://example.org/',
    },
  });
  expect(away.status()).toBe(403);
});

test('a long name of a pet is read whole', async ({ page }) => {
  await owner(page.request);
  const name = 'Kira Valentina de la Rosa y Montesinos';
  await page.request.post(`${API}/me/pets`, {
    headers: { origin },
    data: { name, species: 'cat', size: null, birthYear: null, notes: null },
  });
  await page.goto('/pets');
  const shown = page.getByText(name, { exact: true }).filter({ visible: true });
  await expect(shown).toBeVisible();
  const cut = await shown.evaluate(
    (e) => e.scrollWidth > e.clientWidth || getComputedStyle(e).textOverflow === 'ellipsis',
  );
  expect(cut).toBe(false);
});

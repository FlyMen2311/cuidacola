// Spec 039: whoever has not completed their profile can still sign out and reach their data.
import { expect, test } from '@playwright/test';

import { API, audit, confirmationFor, origin, owner } from './helpers.js';
import { unique } from './unique.js';

const button = (page, name) => page.getByRole('button', { name }).filter({ visible: true });
const heading = (page, name) => page.getByRole('heading', { name }).filter({ visible: true });
const line = (page, name) =>
  page.getByRole('main').getByText(name, { exact: true }).filter({ visible: true });

/** Signed in, with the profile still to complete. */
async function newcomer(page) {
  const email = `e2e-way-out-${unique()}@example.com`;
  const created = await page.request.post(`${API}/auth/sign-up/email`, {
    headers: { origin },
    data: {
      email,
      password: `clave-${unique()}`,
      name: 'Lola',
      isAdult: true,
      acceptTerms: true,
    },
  });
  expect(created.ok()).toBe(true);
  await page.request.get(await confirmationFor(page.request, email), { maxRedirects: 0 });
  await page.goto('/account');
  await expect(heading(page, 'Hola, Lola')).toBeVisible();
  return email;
}

test('they see whose account it is, and sign out', async ({ page }) => {
  const email = await newcomer(page);
  await expect(line(page, `Has entrado con ${email}`)).toBeVisible();
  await expect.poll(() => audit(page)).toEqual([]);

  // Without a connection it is said, and they are still in.
  await page.route('**/auth/sign-out', (route) => route.abort());
  await line(page, 'Cerrar sesión').click();
  await expect(page.getByRole('alert').filter({ visible: true })).toBeVisible();
  await expect(heading(page, 'Hola, Lola')).toBeVisible();
  await page.unroute('**/auth/sign-out');

  await line(page, 'Cerrar sesión').click();
  await expect(page).toHaveURL(/\/$/);
  const session = await page.request.get(`${API}/auth/get-session`);
  expect(await session.json()).toBeNull();
});

test('they reach their data, and come back', async ({ page }) => {
  await newcomer(page);
  await line(page, 'Mis datos').click();
  await expect(heading(page, 'Mis datos')).toBeVisible();
  await expect(button(page, 'Descargar mis datos')).toBeVisible();
  await expect(button(page, 'Borrar mi cuenta')).toBeVisible();
  await page.goBack();
  await expect(heading(page, 'Hola, Lola')).toBeVisible();
});

test('with the profile complete, editing it stays as it was', async ({ page }) => {
  await owner(page.request);
  await page.goto('/profile');
  await expect(button(page, 'Guardar')).toBeVisible();
  await expect(page.getByText(/^Has entrado con/)).toHaveCount(0);
});

test('while the profile is being saved, the ways out wait', async ({ page }) => {
  await newcomer(page);
  await page.route('**/me/profile', async (route) => {
    await new Promise((done) => setTimeout(done, 1500));
    await route.continue();
  });
  await page.getByLabel('Apellidos').fill('Gil');
  await page.getByLabel('Código postal').fill('46006');
  await page.getByLabel('Municipio').fill('Valencia');
  await button(page, 'Guardar').click();
  // Where a finger would land: going to another screen now would end in being brought back from it.
  const visited = [];
  page.on('framenavigated', (frame) => visited.push(new URL(frame.url()).pathname));
  const box = await line(page, 'Mis datos').boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page).not.toHaveURL(/\/profile\?|\/data/);
  await expect(heading(page, 'Hola, Lola')).toHaveCount(0);
  expect(visited).not.toContain('/data');
});

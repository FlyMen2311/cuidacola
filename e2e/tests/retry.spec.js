import { expect, test } from '@playwright/test';

import { API, audit, origin, owner, query, sitter } from './helpers.js';

// «No hay conexión. Inténtalo de nuevo» has to come with the way to do it: without it the only way out
// was to leave the screen, or to know that a browser can reload.
const offline = (page, url) => page.route(url, (route) => route.abort());

test('a screen that could not load offers to try again, and then loads', async ({
  page,
  playwright,
}) => {
  const theirs = await playwright.request.newContext();
  const email = await sitter(theirs, 'Vera');
  await theirs.dispose();
  const [{ id }] = await query('select id from "user" where email = $1', [email]);
  await owner(page.request);
  const { pets } = await (await page.request.get(`${API}/me/pets`)).json();
  const kira = `/pet?id=${pets[0].id}`;

  for (const [path, url, loaded] of [
    ['/pets', `${API}/me/pets`, () => page.getByRole('button', { name: /^Kira/ })],
    [kira, `${API}/me/pets`, () => page.getByRole('button', { name: 'Guardar mascota' })],
    ['/bookings', `${API}/me/bookings`, () => page.getByText('Aún no tienes reservas')],
    [`/book?sitter=${id}`, `${API}/sitters/${id}`, () => page.getByText('Para quién').first()],
  ]) {
    await offline(page, url);
    await page.goto(path);
    const retry = page.getByRole('button', { name: 'Reintentar' });
    await expect(retry, path).toBeVisible();
    await expect.poll(() => audit(page)).toEqual([]);
    await page.unroute(url);
    await retry.click();
    await expect(loaded(), path).toBeVisible();
    await expect(retry, path).toHaveCount(0);
  }
});

// The menu of the account was made twice while these two pages loaded, and a click landing between one
// and the other was lost.
test('the menu of the account stays the same one while a page loads', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'on a phone the menu is a page of its own');
  await sitter(page.request, 'Vera');
  const added = await page.request.post(`${API}/me/pets`, {
    headers: { origin },
    data: { name: 'Toby', species: 'dog', size: 'medium', birthYear: null, notes: null },
  });
  expect(added.ok()).toBe(true);
  const { id } = await added.json();
  for (const [path, url] of [
    ['/sitter', `${API}/me/sitter-offer`],
    [`/pet?id=${id}`, `${API}/me/pets`],
  ]) {
    // Slow enough to hold the menu of the page that is still loading.
    await page.route(url, async (route) => {
      await new Promise((done) => setTimeout(done, 1500));
      await route.continue();
    });
    await page.goto(path);
    const line = page.getByRole('navigation').getByRole('link', { name: 'Mis datos' });
    await expect(line).toBeVisible();
    const menu = await line.elementHandle();
    await expect(page.getByRole('button', { name: /^Guardar/ })).toBeVisible();
    expect([path, await menu.evaluate((element) => element.isConnected)]).toEqual([path, true]);
    await page.unroute(url);
  }
});

test('adding a pet does not wait for the ones there are', async ({ page }) => {
  await owner(page.request);
  await offline(page, `${API}/me/pets`);
  await page.goto('/pet');
  await expect(page.getByLabel('Nombre', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reintentar' })).toHaveCount(0);
});

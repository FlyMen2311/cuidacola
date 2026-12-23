// The server sends the page ready to be read, and on a slow connection people write in it before its code arrives.
import { expect, test } from '@playwright/test';

import { owner } from './helpers.js';

/** Holds the code of the page until it is let go. */
const holdCode = async (page) => {
  let letGo;
  const held = new Promise((resolve) => {
    letGo = resolve;
  });
  await page.route(/\/_expo\/static\/js\/.*\.js$/, async (route) => {
    await held;
    await route.continue();
  });
  return letGo;
};

test('the postal code written while the page loads is the one looked for', async ({ page }) => {
  // Their profile says 46006: it must not take the place of what was written.
  await owner(page.request);
  const letGo = await holdCode(page);
  await page.goto('/', { waitUntil: 'commit' });
  const box = page.getByLabel('Tu código postal');
  await box.fill('46001');
  const known = page.waitForResponse((response) => response.url().endsWith('/v1/me'));
  letGo();
  await known;
  await expect(box).toHaveValue('46001');
  await page.getByRole('radio', { name: 'Paseos' }).click();
  await page.getByRole('button', { name: 'Buscar cuidador' }).click();
  await expect(
    page.getByRole('button', { name: /^46001 · Paseos/ }).filter({ visible: true }),
  ).toBeVisible();
});

test('the email written while the page to sign in loads stays', async ({ page }) => {
  const letGo = await holdCode(page);
  await page.goto('/sign-in', { waitUntil: 'commit' });
  const box = page.getByRole('textbox', { name: 'Correo electrónico' });
  await box.fill('ana@example.com');
  letGo();
  await page.waitForLoadState('networkidle');
  await page.getByLabel('Contraseña', { exact: true }).fill('no-es-esta-clave');
  await expect(box).toHaveValue('ana@example.com');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  // It was sent, and not refused for lack of an email.
  await expect(page.getByText('Correo o contraseña incorrectos')).toBeVisible();
});

for (const [path, label] of [
  ['/', 'Tu código postal'],
  ['/search', 'Código postal'],
]) {
  test(`the postal code of the profile does not get in the way of who is about to write, in ${path}`, async ({
    page,
  }) => {
    await owner(page.request);
    let letGo;
    const held = new Promise((resolve) => {
      letGo = resolve;
    });
    await page.route(/\/v1\/me$/, async (route) => {
      await held;
      await route.continue();
    });
    const asked = page.waitForRequest(/\/v1\/me$/);
    await page.goto(path);
    await asked;
    const box = page.getByLabel(label).filter({ visible: true });
    await box.click();
    const known = page.waitForResponse(/\/v1\/me$/);
    letGo();
    await (await known).finished();
    // Time enough for the page to act on it.
    await page.evaluate(() => new Promise((done) => setTimeout(done, 100)));
    await page.keyboard.type('46001');
    await expect(box).toHaveValue('46001');
  });
}

test('the service chosen while the page loads is the one looked for', async ({ page }) => {
  const letGo = await holdCode(page);
  await page.goto('/', { waitUntil: 'commit' });
  await page.getByRole('radio', { name: 'Visitas' }).click();
  // Changing one's mind counts too.
  await page.getByRole('radio', { name: 'Paseos' }).click();
  await page.getByLabel('Tu código postal').fill('46001');
  letGo();
  await expect(page.getByRole('radio', { name: 'Paseos' })).toBeChecked();
  await page.getByRole('button', { name: 'Buscar cuidador' }).click();
  await expect(
    page.getByRole('button', { name: /^46001 · Paseos/ }).filter({ visible: true }),
  ).toBeVisible();
});

test('a box ticked while the page loads stays ticked, and one unticked does not', async ({
  page,
}) => {
  const letGo = await holdCode(page);
  await page.goto('/sign-up', { waitUntil: 'commit' });
  const boxes = page.getByRole('checkbox');
  await boxes.nth(0).click();
  await boxes.nth(1).click();
  await boxes.nth(1).click();
  letGo();
  await expect(boxes.nth(0)).toBeChecked();
  await expect(boxes.nth(1)).not.toBeChecked();
  // From here on it is an ordinary box.
  await boxes.nth(0).click();
  await expect(boxes.nth(0)).not.toBeChecked();
});

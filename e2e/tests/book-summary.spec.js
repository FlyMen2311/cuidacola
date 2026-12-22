import { expect, test } from '@playwright/test';

import { API, audit, origin, owner, PICTURE, query, sitter } from './helpers.js';

const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];

async function bookPage(page, playwright) {
  const theirs = await playwright.request.newContext();
  const email = await sitter(theirs, 'Vera', EVERY_DAY);
  await theirs.dispose();
  const [{ id }] = await query('select id from "user" where email = $1', [email]);
  await owner(page.request);
  // Kira has a photo: the pets are chosen by it (spec 025, mockup of «Pedir una reserva»).
  const { pets } = await (await page.request.get(`${API}/me/pets`)).json();
  const photo = await page.request.put(`${API}/me/pets/${pets[0].id}/photo`, {
    headers: { origin, 'content-type': 'image/png' },
    data: PICTURE,
  });
  expect(photo.ok()).toBe(true);
  await page.goto(`/book?sitter=${id}`);
  const kira = page.getByRole('checkbox', { name: 'Kira' });
  await expect(kira).toBeVisible();
  await expect(kira.getByRole('img', { name: 'Kira' })).toBeVisible();
}

test('on a desktop the summary says what is missing and then shows the total', async ({
  page,
  playwright,
  isMobile,
}) => {
  test.skip(isMobile, 'the side summary is for desktops');
  await bookPage(page, playwright);
  await expect(page.getByText('Elige los días', { exact: true })).toBeVisible();
  const send = page.getByRole('button', { name: 'Enviar solicitud' });
  await expect(send).toBeDisabled();
  await expect(page.getByText('9,50 €', { exact: true })).toHaveCount(0);
  // Next month, so that the day is ahead whenever this runs.
  await page.getByRole('button', { name: 'Mes siguiente' }).click();
  await page.getByRole('button', { name: /, 10 de / }).click();
  await expect(page.getByText('9,50 €', { exact: true })).toBeVisible();
  await expect(send).toBeEnabled();
  // Three days: the total says how it is made, as in the mockup.
  await page.getByRole('button', { name: /, 12 de / }).click();
  await expect(page.getByText('28,50 €', { exact: true })).toBeVisible();
  await expect(page.getByText('3 días × 9,50 €', { exact: true })).toBeVisible();
  await expect.poll(() => audit(page)).toEqual([]);
});

test('on a phone the form goes on as before', async ({ page, playwright, isMobile }) => {
  test.skip(!isMobile, 'the bottom summary is for phones');
  await bookPage(page, playwright);
  const send = page.getByRole('button', { name: 'Enviar solicitud' });
  await expect(send).toBeEnabled();
  await send.click();
  await expect(page.getByText('Elige las fechas', { exact: true })).toBeVisible();
  await expect(
    page.getByText('Elige los días', { exact: true }).filter({ visible: true }),
  ).toHaveCount(0);
  // Next month, so that the day is ahead whenever this runs.
  await page.getByRole('button', { name: 'Mes siguiente' }).click();
  await page.getByRole('button', { name: /, 10 de / }).click();
  await expect(page.getByText('Total: 9,50 €', { exact: true })).toBeVisible();
  await expect(send).toBeEnabled();
  await expect.poll(() => audit(page)).toEqual([]);
});

test('the calendar says aloud which days are chosen, and the month when it changes', async ({
  page,
  playwright,
}) => {
  await bookPage(page, playwright);
  const chosen = page.getByRole('button', { name: /, \d+ de /, pressed: true });
  await expect(chosen).toHaveCount(0);
  await page.getByRole('button', { name: 'Mes siguiente' }).click();
  const next = new Date();
  next.setDate(1);
  next.setMonth(next.getMonth() + 1);
  const month = next.toLocaleDateString('es-ES', { month: 'long' });
  await expect(
    page.locator('[aria-live="polite"]').filter({ hasText: new RegExp(`^${month}`, 'i') }),
  ).toBeVisible();

  await page.getByRole('button', { name: /, 10 de / }).click();
  await expect(chosen).toHaveCount(1);
  await page.getByRole('button', { name: /, 12 de / }).click();
  await expect(chosen).toHaveCount(3);
  await expect(page.getByRole('button', { name: /, 11 de /, pressed: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /, 13 de /, pressed: false })).toBeVisible();
  await expect.poll(() => audit(page)).toEqual([]);
});

test('the bottom bar says which tab is open', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'the bottom bar is for phones');
  await owner(page.request);
  await page.goto('/account');
  await expect(page.getByRole('tab', { selected: true })).toHaveText('Cuenta');
  await page.getByRole('tab', { name: 'Reservas' }).click();
  await expect(page.getByRole('tab', { selected: true })).toHaveText('Reservas');
});

import { expect, test } from '@playwright/test';

import { audit, owner, query, sitter } from './helpers.js';

const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];

async function bookPage(page, playwright) {
  const theirs = await playwright.request.newContext();
  const email = await sitter(theirs, 'Vera', EVERY_DAY);
  await theirs.dispose();
  const [{ id }] = await query('select id from "user" where email = $1', [email]);
  await owner(page.request);
  await page.goto(`/book?sitter=${id}`);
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

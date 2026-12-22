import { expect, test } from '@playwright/test';

import { API, audit, origin, owner } from './helpers.js';

test('a glance tells downloading my data from deleting it', async ({ page }) => {
  await owner(page.request);
  await page.goto('/data');
  const marks = page.getByTestId('card-mark');
  await expect(page.getByRole('button', { name: 'Descargar mis datos' })).toBeVisible();
  await expect(marks.filter({ visible: true })).toHaveCount(2);
  await expect.poll(() => audit(page)).toEqual([]);
});

test('the age of a pet stays on one line', async ({ page, isMobile }) => {
  await owner(page.request);
  const added = await page.request.post(`${API}/me/pets`, {
    headers: { origin },
    data: { name: 'Toby', species: 'dog', size: 'medium', birthYear: 2019, notes: null },
  });
  expect(added.ok()).toBe(true);
  if (!isMobile) await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/pets');
  const age = page.getByText(`${new Date().getFullYear() - 2019} años`);
  await expect(age).toBeVisible();
  const { lines, text } = await age.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    return { lines: range.getClientRects().length, text: element.textContent };
  });
  expect(`${text}: ${lines}`).toBe(`${text}: 1`);
});

test('the parts of the account have a title as large as any other page', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'on a phone the title sits next to the back button');
  await owner(page.request);
  for (const [path, name] of [
    ['/bookings', 'Mis reservas'],
    ['/pets', 'Mis mascotas'],
    ['/data', 'Mis datos'],
  ]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name, exact: true })).toHaveCSS('font-size', '32px');
  }
});

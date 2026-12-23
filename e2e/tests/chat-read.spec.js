import { expect, test } from '@playwright/test';
import { API } from './helpers.js';
import { answered } from './reviews.js';

test('a message is told as read again when it could not be the first time', async ({
  page,
  playwright,
}) => {
  const theirs = await playwright.request.newContext();
  const { id } = await answered(page.request, theirs);
  const sent = await theirs.post(`${API}/me/bookings/${id}/messages`, {
    data: { body: 'Ya estamos en el parque.' },
  });
  expect(sent.ok()).toBe(true);
  await theirs.dispose();

  let tries = 0;
  await page.route(/\/messages\/read$|\/read$/, (route) => {
    tries += 1;
    return tries === 1 ? route.abort() : route.continue();
  });
  const told = page.waitForResponse(
    (response) => response.url().endsWith('/read') && response.ok(),
  );
  await page.goto(`/chat?booking=${id}`);
  await expect(page.getByText('Ya estamos en el parque.')).toBeVisible();
  await told;
  expect(tries).toBe(2);
  await expect(page.getByText('No hay conexión')).toHaveCount(0);
});

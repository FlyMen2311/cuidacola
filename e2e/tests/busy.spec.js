// Constitution and spec 002, FR-008: with a slow connection a button says it is working, and sends once.
import { expect, test } from '@playwright/test';

import { API, owner } from './helpers.js';
import { answered } from './reviews.js';

/** Holds what changes something until it is let go, and counts it. */
const hold = async (page) => {
  const sent = [];
  let letGo;
  const held = new Promise((resolve) => {
    letGo = resolve;
  });
  await page.route(
    (url) => url.host === new URL(API).host,
    async (route) => {
      if (route.request().method() === 'DELETE') {
        sent.push(route.request().url());
        await held;
      }
      await route.continue();
    },
  );
  return { sent, letGo };
};

const pressTwice = async (page, button) => {
  const { sent, letGo } = await hold(page);
  await button.click();
  await expect(button).toBeDisabled();
  await expect(button).toHaveAttribute('aria-busy', 'true');
  await button.click({ force: true });
  expect(sent).toHaveLength(1);
  letGo();
};

test('deleting a pet waits, and is sent once', async ({ page }) => {
  await owner(page.request);
  const { pets } = await (await page.request.get(`${API}/me/pets`)).json();
  await page.goto(`/pet?id=${pets[0].id}`);
  await page.getByRole('button', { name: 'Borrar mascota' }).click();
  await pressTwice(page, page.getByRole('button', { name: 'Sí, borrar' }));
  await expect(page).toHaveURL(/\/pets$/);
});

test('unblocking says it next to the button when it fails, waits, and is sent once', async ({
  page,
  playwright,
}) => {
  const theirs = await playwright.request.newContext();
  const { id } = await answered(page.request, theirs);
  await theirs.dispose();
  await page.goto(`/bookings/${id}`);
  await page.getByRole('button', { name: 'Ayuda con esta reserva' }).click();
  await page.getByRole('button', { name: 'Bloquear a Vera' }).click();
  await page.getByRole('button', { name: 'Sí, bloquear' }).click();
  await expect(page.getByText('Has bloqueado a Vera')).toBeVisible();

  await page.goto('/blocked');
  const button = page.getByRole('button', { name: 'Desbloquear' });
  await expect(button).toBeVisible();
  await page.route(/\/me\/blocks\//, (route) => route.abort());
  await button.click();
  await expect(page.getByRole('alert')).toHaveText('No hay conexión. Inténtalo de nuevo.');
  // Trying again is the same button: another one that only read the list again would mislead.
  await expect(page.getByRole('button', { name: 'Reintentar' })).toHaveCount(0);
  await page.unrouteAll();

  await pressTwice(page, button);
  await expect(page.getByText('Vera S.')).toHaveCount(0);
});

// Spec 042: a button that is already seen stays where it is while the rest of the page arrives.
import { expect, test } from '@playwright/test';

import { origin, query, sitter } from './helpers.js';
import { answered } from './reviews.js';

const DAY = 24 * 60 * 60 * 1000;
const day = (from) => new Date(Date.now() + from * DAY).toISOString().slice(0, 10);

/** Holds what each address answers until it is let go. */
async function hold(page, parts) {
  const letGo = {};
  for (const [name, address] of Object.entries(parts)) {
    const held = new Promise((resolve) => {
      letGo[name] = resolve;
    });
    await page.route(address, async (route) => {
      await held;
      await route.continue();
    });
  }
  return letGo;
}

/** Where every button in sight is, once nothing moves by itself. */
async function places(page) {
  const look = () =>
    page.evaluate(() => {
      // By itself and not by its name, which two of them can share.
      window.known ??= new Map();
      const all = {};
      for (const one of document.querySelectorAll('button, [role=button], a[href], input')) {
        const box = one.getBoundingClientRect();
        if (!box.width || !one.checkVisibility({ opacityProperty: true })) continue;
        if (!window.known.has(one)) window.known.set(one, window.known.size);
        const name = (one.getAttribute('aria-label') || one.textContent || one.tagName).trim();
        all[`${name.slice(0, 40)} #${window.known.get(one)}`] = Math.round(
          box.top + window.scrollY,
        );
      }
      return all;
    });
  let last;
  await expect
    .poll(async () => {
      const before = JSON.stringify(await look());
      await page.waitForTimeout(150);
      last = await look();
      return JSON.stringify(last) === before;
    })
    .toBe(true);
  return last;
}

/** What was there before and is somewhere else now. */
const moved = (before, after) =>
  Object.keys(before).filter((name) => name in after && Math.abs(after[name] - before[name]) > 2);

async function staysStill(page, letGo, order) {
  let before = await places(page);
  for (const part of order) {
    const answer = page.waitForResponse((one) => one.url().endsWith(`/${part}`));
    letGo[part]();
    await answer;
    const after = await places(page);
    expect(moved(before, after), `when the ${part} arrives`).toEqual([]);
    before = after;
  }
  return before;
}

const PARTS = {
  payment: /\/bookings\/[^/]+\/payment$/,
  dispute: /\/bookings\/[^/]+\/dispute$/,
  review: /\/bookings\/[^/]+\/review$/,
};

for (const order of [
  ['payment', 'dispute', 'review'],
  ['review', 'payment', 'dispute'],
  ['dispute', 'review', 'payment'],
]) {
  test(`a finished booking stays still, the ${order[2]} last`, async ({ page, playwright }) => {
    const theirs = await playwright.request.newContext();
    const { id } = await answered(page.request, theirs);
    await theirs.dispose();
    // Still to be reviewed: one button more over the rest.
    await query("delete from review where booking_id = $1 and direction = 'owner_to_sitter'", [id]);
    const letGo = await hold(page, PARTS);
    await page.goto(`/bookings/${id}`);
    // What is known of it does not wait.
    await expect(page.getByText('Paseos').filter({ visible: true }).last()).toBeVisible();
    await expect(page.getByText('9,50 €').filter({ visible: true }).last()).toBeVisible();
    await staysStill(page, letGo, order);
    await page.getByRole('button', { name: 'Ayuda con esta reserva' }).click();
    await expect(page.getByRole('button', { name: 'Bloquear a Vera' })).toBeVisible();
  });
}

test('a booking to pay stays still', async ({ page, playwright }) => {
  const theirs = await playwright.request.newContext();
  const { id } = await answered(page.request, theirs);
  await theirs.dispose();
  await query('delete from payment where booking_id = $1', [id]);
  await query('update booking set from_date = $2, to_date = $2 where id = $1', [id, day(3)]);
  const letGo = await hold(page, PARTS);
  await page.goto(`/bookings/${id}`);
  await staysStill(page, letGo, ['payment']);
  await expect(
    page.getByRole('button', { name: /^Pagar/ }).filter({ visible: true }),
  ).toBeVisible();
});

test('a booking that the sitter cancelled stays still when who can take it arrives', async ({
  page,
  playwright,
}) => {
  const theirs = await playwright.request.newContext();
  const { id } = await answered(page.request, theirs);
  await theirs.dispose();
  await query(
    "update booking set status = 'cancelled', cancelled_by = 'sitter', cancelled_on = current_date, refund_cents = 950, from_date = $2, to_date = $2 where id = $1",
    [id, day(3)],
  );
  const letGo = await hold(page, { ...PARTS, substitutes: /\/substitutes$/ });
  await page.goto(`/bookings/${id}`);
  await staysStill(page, letGo, ['payment', 'substitutes']);
  await expect(page.getByRole('button', { name: 'Ayuda con esta reserva' })).toBeVisible();
});

test('a part that is not theirs to see does not keep the rest waiting', async ({
  page,
  playwright,
}) => {
  const theirs = await playwright.request.newContext();
  const { id } = await answered(page.request, theirs);
  await theirs.dispose();
  await page.route(PARTS.dispute, (route) =>
    route.fulfill({
      status: 404,
      headers: {
        'access-control-allow-origin': origin,
        'access-control-allow-credentials': 'true',
      },
      json: { status: 404 },
    }),
  );
  await page.goto(`/bookings/${id}`);
  await expect(page.getByRole('button', { name: 'Ayuda con esta reserva' })).toBeVisible();
});

test('the fields of the offer stay still when the photos arrive', async ({ page, isMobile }) => {
  await sitter(page.request, 'Vera');
  const letGo = await hold(page, { gallery: /\/me\/gallery$/ });
  await page.goto('/sitter');
  const save = page.getByRole('button', { name: 'Guardar mi oferta' });
  // On a phone the photos are over the fields, which come out with them; on a desktop they are elsewhere.
  if (!isMobile) await expect(save).toBeVisible();
  await staysStill(page, letGo, ['gallery']);
  await expect(save).toBeVisible();
});

test('without the photos the offer can still be filled in', async ({ page }) => {
  await sitter(page.request, 'Vera');
  await page.route(/\/me\/gallery$/, (route) => route.abort());
  await page.goto('/sitter');
  await expect(page.getByRole('button', { name: 'Guardar mi oferta' })).toBeVisible();
});

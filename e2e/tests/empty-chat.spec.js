// Spec 025, T008: an empty chat that invites the first message.
import { expect, test } from '@playwright/test';

import { API, audit, origin, owner, query, sitter } from './helpers.js';

const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];
const day = (days) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

test('an empty chat offers first messages, which go to the box without being sent', async ({
  page,
  playwright,
}) => {
  const theirs = await playwright.request.newContext();
  const email = await sitter(theirs, 'Vera', EVERY_DAY);
  await theirs.dispose();
  const [{ id: sitterId }] = await query('select id from "user" where email = $1', [email]);
  await owner(page.request);
  const { pets } = await (await page.request.get(`${API}/me/pets`)).json();
  const asked = await page.request.post(`${API}/me/bookings`, {
    headers: { origin },
    data: {
      sitterId,
      service: 'walks',
      from: day(6),
      to: day(6),
      petIds: [pets[0].id],
      message: null,
    },
  });
  expect(asked.ok()).toBe(true);
  const { id } = await asked.json();
  await page.goto(`/chat?booking=${id}`);

  // The other person's face and an invitation, not a blank space.
  await expect(page.getByText('Saluda a Vera', { exact: true })).toBeVisible();
  // The notice of paying in the app, in a card of its own with its sign.
  const notice = page.getByTestId('chat-safe');
  await expect(notice).toContainText('Habla y paga dentro de la app');
  await expect(notice.locator('svg')).toHaveCount(1);

  const starters = page.getByTestId('starter');
  await expect(starters).toHaveCount(3);
  const first = '¿Qué días te vienen bien?';
  await page.getByRole('button', { name: first }).click();
  await expect(page.getByLabel('Escribe un mensaje…')).toHaveValue(first);
  // Once something is written they go out of the way (spec 027).
  await expect(starters).toHaveCount(0);
  // Put in the box, not sent.
  const [{ n }] = await query('select count(*)::int as n from chat_message where booking_id = $1', [
    id,
  ]);
  expect(n).toBe(0);
  await expect.poll(() => audit(page)).toEqual([]);

  // Once written, the starters go away and the notice stays.
  await page.getByRole('button', { name: 'Enviar' }).click();
  await expect(starters).toHaveCount(0);
  await expect(page.getByText(first, { exact: true })).toBeVisible();
  await expect(notice).toBeVisible();
});

test('on a phone, «Pagar» in the summary of the booking is a button of its own', async ({
  page,
  playwright,
  isMobile,
}) => {
  test.skip(!isMobile, 'the summary above the messages is for phones');
  const theirs = await playwright.request.newContext();
  const email = await sitter(theirs, 'Vera', EVERY_DAY);
  await theirs.dispose();
  const [{ id: sitterId }] = await query('select id from "user" where email = $1', [email]);
  await owner(page.request);
  const { pets } = await (await page.request.get(`${API}/me/pets`)).json();
  const asked = await page.request.post(`${API}/me/bookings`, {
    headers: { origin },
    data: {
      sitterId,
      service: 'walks',
      from: day(6),
      to: day(6),
      petIds: [pets[0].id],
      message: null,
    },
  });
  const { id } = await asked.json();
  // The sitter accepted: the owner has to pay.
  await query("update booking set status = 'awaiting_payment' where id = $1", [id]);
  await page.goto(`/chat?booking=${id}`);

  const pay = page.getByRole('button', { name: /^Pagar/ });
  await expect(pay).toBeVisible();
  // A button inside another one cannot be reached on its own by a screen reader.
  expect(
    await pay.evaluate((node) => Boolean(node.parentElement?.closest('[role="button"]'))),
  ).toBe(false);
  await expect.poll(() => audit(page)).toEqual([]);
});

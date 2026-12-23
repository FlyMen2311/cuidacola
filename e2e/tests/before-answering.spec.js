// Spec 043: what is needed to decide on a booking is in sight, before answering it.
import { expect, test } from '@playwright/test';
import { API, origin, owner, query, sitter } from './helpers.js';

const DAY = 86_400_000;
const inDays = (many) => new Date(Date.now() + many * DAY).toISOString().slice(0, 10);
const written = (day, options) =>
  new Intl.DateTimeFormat('es-ES', { ...options, timeZone: 'UTC' }).format(new Date(day));
const long = (day) => written(day, { weekday: 'long', day: 'numeric', month: 'long' });
const short = (day) => written(day, { weekday: 'short', day: 'numeric', month: 'short' });
const says = (page, text) => page.getByText(text).filter({ visible: true });

/** A walk that the owner asks for and nobody has answered yet. */
async function asked(ownerRequest, sitterRequest) {
  const email = await sitter(sitterRequest, 'Vera', [1, 2, 3, 4, 5, 6, 7]);
  const [{ id: sitterId }] = await query('select id from "user" where email = $1', [email]);
  await owner(ownerRequest);
  const { pets } = await (await ownerRequest.get(`${API}/me/pets`)).json();
  const day = inDays(5);
  const made = await ownerRequest.post(`${API}/me/bookings`, {
    headers: { origin },
    data: { sitterId, service: 'walks', from: day, to: day, petIds: [pets[0].id], message: null },
  });
  expect(made.ok(), await made.text()).toBe(true);
  return { ...(await made.json()), day };
}

test('the sitter reads what they will get and until when they can answer', async ({
  page,
  playwright,
}) => {
  const { id, day } = await asked(await playwright.request.newContext(), page.request);
  const { payoutCents } = await (await page.request.get(`${API}/me/bookings/${id}/payment`)).json();
  const amount = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(
    payoutCents / 100,
  );
  await page.goto(`/bookings/${id}`);
  await expect(says(page, `Recibirás ${amount}, ya sin la comisión.`)).toBeVisible();
  await expect(says(page, `Puedes responder hasta el ${long(day)}.`)).toBeVisible();
  await expect(says(page, short(day)).first()).toBeVisible();

  await page.getByRole('button', { name: 'Aceptar' }).click();
  await expect(says(page, 'Aceptada. Falta el pago de Nora.')).toBeVisible();
  await expect(says(page, /Puedes responder hasta/)).toHaveCount(0);
});

test('the owner reads until when they can be answered', async ({ page, playwright }) => {
  const { id, day } = await asked(page.request, await playwright.request.newContext());
  await page.goto(`/bookings/${id}`);
  await expect(says(page, `Puede responder hasta el ${long(day)}.`)).toBeVisible();
  await expect(says(page, /Recibirás/)).toHaveCount(0);
  await page.goto('/bookings');
  await expect(says(page, short(day)).first()).toBeVisible();
  await page.goto(`/chat?booking=${id}`);
  await expect(says(page, short(day)).first()).toBeVisible();
});

test('without the amount the sitter can still accept', async ({ page, playwright }) => {
  const { id } = await asked(await playwright.request.newContext(), page.request);
  await page.route(/\/payment$/, (route) => route.abort());
  await page.goto(`/bookings/${id}`);
  await expect(says(page, /Puedes responder hasta/)).toBeVisible();
  await expect(says(page, /no hemos podido cargar|No hemos podido cargar/)).toBeVisible();
  await expect(says(page, /Recibirás/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Aceptar' }).click();
  await expect(says(page, 'Aceptada. Falta el pago de Nora.')).toBeVisible();
});

test('the buttons to answer stay still when the amount arrives', async ({ page, playwright }) => {
  const { id } = await asked(await playwright.request.newContext(), page.request);
  let letGo;
  const held = new Promise((done) => {
    letGo = done;
  });
  await page.route(/\/payment$/, async (route) => {
    await held;
    await route.continue();
  });
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(`/bookings/${id}`);
  const accept = page.getByRole('button', { name: 'Aceptar' });
  await expect(says(page, /Puedes responder hasta/)).toBeVisible();
  // The card comes in with a short animation: measured once it is still.
  await page.waitForTimeout(800);
  const before = await accept.boundingBox();
  letGo();
  await expect(says(page, /^Recibirás .* ya sin la comisión\.$/)).toBeVisible();
  expect(await accept.boundingBox()).toEqual(before);
});

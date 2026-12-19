import { expect } from '@playwright/test';

import { API, confirmationFor, MAIL, origin, owner, query, sitter } from './helpers.js';
import { unique } from './unique.js';

const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];
const day = (days) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

/** A finished booking where the owner left a review and the sitter answered it. */
export async function answered(ownerRequest, sitterRequest) {
  const email = await sitter(sitterRequest, 'Vera', EVERY_DAY);
  const [{ id: sitterId }] = await query('select id from "user" where email = $1', [email]);
  const ownerEmail = await owner(ownerRequest);
  const send = async (request, path, data) => {
    const response = await request.post(`${API}/me${path}`, { headers: { origin }, data });
    expect(response.ok(), `${path}: ${response.status()}`).toBe(true);
    return response;
  };
  const { pets } = await (await ownerRequest.get(`${API}/me/pets`)).json();
  const booking = await send(ownerRequest, '/bookings', {
    sitterId,
    service: 'walks',
    from: day(3),
    to: day(3),
    petIds: [pets[0].id],
    message: null,
  });
  const { id } = await booking.json();
  // Time travel: the care was two days ago, and it was paid.
  await query(
    "update booking set status = 'accepted', from_date = $2, to_date = $2 where id = $1",
    [id, day(-2)],
  );
  await query(
    `insert into payment (booking_id, status, amount_cents, fee_cents, payout_cents, reference)
     values ($1, 'released', 950, 143, 807, 'sim_' || $1)`,
    [id],
  );
  const comment = `Llegó tarde ${unique()}`;
  await send(ownerRequest, `/bookings/${id}/review`, { rating: 3, comment });
  await send(sitterRequest, `/bookings/${id}/review`, { rating: 5, comment: null });
  const answer = `No sabes tratar a un perro ${unique()}`;
  await send(sitterRequest, `/bookings/${id}/reviews/owner_to_sitter/reply`, { body: answer });
  return { id, sitterId, comment, answer, sitterEmail: email, ownerEmail };
}

/** The panel, open on the reported reviews and answers. It only works on a desktop, whatever the project. */
export async function panel(browser) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    isMobile: false,
    hasTouch: false,
  });
  const email = `e2e-team-${unique()}@example.com`;
  await context.request.post(`${API}/auth/sign-up/email`, {
    headers: { origin },
    data: {
      email,
      password: `clave-de-equipo-${unique()}`,
      name: 'Eva',
      isAdult: true,
      acceptTerms: true,
    },
  });
  await context.request.get(await confirmationFor(context.request, email), { maxRedirects: 0 });
  await query('insert into admin (user_id) select id from "user" where email = $1', [email]);
  const page = await context.newPage();
  await page.goto('/admin/reviews');
  return page;
}

/** Takes a decision about the text on the card, and the cause when it is withdrawn. */
export async function decide(page, card, outcome, reason, cause) {
  await page.getByRole('button', { name: card }).click();
  await page.getByRole('radio', { name: outcome }).click();
  if (cause) await page.getByRole('radio', { name: cause }).click();
  await page.getByLabel('Motivo de la decisión').fill(reason);
  await page.getByRole('button', { name: 'Registrar decisión' }).click();
  await page.getByRole('button', { name: 'Sí, registrar' }).click();
}

/** The subjects of the mail that reached this address. */
export const subjects = async (request, email) => {
  const found = await request.get(`${MAIL}/search`, { params: { query: `to:${email}` } });
  return (await found.json()).messages.map((one) => one.Subject);
};

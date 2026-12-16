import { expect, test } from '@playwright/test';

import { API, audit, confirmationFor, MAIL, origin, owner, query, sitter } from './helpers.js';
import { unique } from './unique.js';

const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];
const day = (days) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

/** A finished booking where the owner left a review and the sitter answered it. */
async function answered(ownerRequest, playwright) {
  const sitterRequest = await playwright.request.newContext();
  const email = await sitter(sitterRequest, 'Vera', EVERY_DAY);
  const [{ id: sitterId }] = await query('select id from "user" where email = $1', [email]);
  await owner(ownerRequest);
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
     values ($1, 'released', 950, 143, 807, 'sim_e2e')`,
    [id],
  );
  await send(ownerRequest, `/bookings/${id}/review`, { rating: 3, comment: 'Llegó tarde' });
  await send(sitterRequest, `/bookings/${id}/review`, { rating: 5, comment: null });
  const answer = `No sabes tratar a un perro ${unique()}`;
  await send(sitterRequest, `/bookings/${id}/reviews/owner_to_sitter/reply`, { body: answer });
  await sitterRequest.dispose();
  return { id, sitterId, answer };
}

/** The panel, open on the reported answers. It only works on a desktop, whatever the project. */
async function panel(browser) {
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
  await page.goto('/admin/replies');
  return page;
}

async function decide(page, answer, outcome, reason) {
  await page.getByRole('button', { name: answer }).click();
  await page.getByRole('radio', { name: outcome }).click();
  await page.getByLabel('Motivo de la decisión').fill(reason);
  await page.getByRole('button', { name: 'Registrar decisión' }).click();
  await page.getByRole('button', { name: 'Sí, registrar' }).click();
}

const subjects = async (request, email) => {
  const found = await request.get(`${MAIL}/search`, { params: { query: `to:${email}` } });
  return (await found.json()).messages.map((one) => one.Subject);
};

test('someone without an account reports an answer, and the team hides it', async ({
  page,
  browser,
  request,
  playwright,
}) => {
  const { sitterId, answer } = await answered(request, playwright);
  const email = `e2e-visitor-${unique()}@example.com`;

  await page.goto(`/sitters/${sitterId}`);
  await expect(page.getByText(answer)).toBeVisible();
  await page.getByRole('button', { name: 'Denunciar: Respuesta de Vera' }).click();
  await page.getByRole('radio', { name: 'Es ofensiva o amenazante' }).click();
  await page.getByRole('button', { name: 'Enviar denuncia' }).click();
  await expect(page.getByText('Escribe tu nombre')).toBeVisible();
  // Things fade in: asked again until they have, and what is really wrong stays wrong.
  await expect.poll(() => audit(page)).toEqual([]);
  await page.getByLabel('Tu nombre').fill('Leo');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByRole('button', { name: 'Enviar denuncia' }).click();
  await expect(page.getByText('Gracias. La revisaremos')).toBeVisible();
  await expect.poll(() => subjects(request, email)).toEqual(['Hemos recibido tu denuncia']);
  // A report alone hides nothing.
  await expect(page.getByText(answer)).toBeVisible();

  const team = await panel(browser);
  await decide(team, answer, 'Ocultar la respuesta', 'Insulta a quien dejó la valoración.');
  await expect(team.getByText('Si hay que volver a mostrarla')).toBeVisible();
  await expect.poll(() => audit(team)).toEqual([]);
  await team.context().close();

  await page.reload();
  await expect(page.getByText('Llegó tarde')).toBeVisible();
  await expect(page.getByText(answer)).toHaveCount(0);
  await expect
    .poll(() => subjects(request, email))
    .toContain('Hemos ocultado la respuesta que denunciaste');
});

test('an answer is reported from the booking after the session ended, and the team keeps it', async ({
  page,
  browser,
  playwright,
}) => {
  const { id, sitterId, answer } = await answered(page.request, playwright);
  await page.goto(`/bookings/${id}`);

  // The booking itself is reported with its own reasons.
  await page.getByRole('button', { name: 'Denunciar un problema' }).click();
  await page.getByRole('radio', { name: 'Trato abusivo' }).click();
  await page.getByRole('button', { name: 'Enviar denuncia' }).click();
  await expect(page.getByText('Gracias, hemos recibido tu denuncia.')).toBeVisible();

  await page.getByRole('button', { name: 'Denunciar: Su respuesta' }).click();
  await page.getByRole('radio', { name: 'Otro motivo' }).click();
  await page.getByLabel('Cuéntanos qué pasa').fill('Cuenta cosas de mi casa');
  await expect(page.getByLabel('Tu nombre')).toHaveCount(0);
  await page.context().clearCookies();
  await page.getByRole('button', { name: 'Enviar denuncia' }).click();
  // What was written stays; only who it is from is missing.
  await page.getByLabel('Tu nombre').fill('Nora');
  await expect(page.getByLabel('Cuéntanos qué pasa')).toHaveValue('Cuenta cosas de mi casa');
  await page.getByLabel('Correo electrónico').fill(`e2e-visitor-${unique()}@example.com`);
  await page.getByRole('button', { name: 'Enviar denuncia' }).click();
  await expect(page.getByText('Gracias. La revisaremos')).toBeVisible();

  const team = await panel(browser);
  await decide(team, answer, 'Mantener la respuesta', 'Es dura, pero solo es una opinión.');
  await expect(team.getByText('No hay nada que decidir')).toBeVisible();
  await team.context().close();

  await page.goto(`/sitters/${sitterId}`);
  await expect(page.getByText(answer)).toBeVisible();
});

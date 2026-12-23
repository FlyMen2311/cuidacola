import { expect, test } from '@playwright/test';
import { API, audit, origin, owner, PICTURE, query, sitter } from './helpers.js';
import { panel } from './reviews.js';
import { unique } from './unique.js';

const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];
const day = (days) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

/** Decides the dispute open on the panel, with its reason, and confirms it. */
async function decide(team, outcome, reason) {
  await team.getByRole('radio', { name: outcome }).click();
  await team.getByLabel('Motivo de la decisión (mínimo 20 caracteres)').fill(reason);
  await team.getByRole('button', { name: 'Decidir', exact: true }).last().click();
  await team.getByRole('button', { name: 'Sí, decidir' }).click();
}

test('the owner opens a dispute with a photo, the team decides, and another person reviews it', async ({
  page,
  browser,
}) => {
  // Four people and six pages, one after another: 15 s on its own, and more when the computer is busy.
  test.slow();
  // The sitter in a browser of their own: they ask for the review.
  const theirs = await browser.newContext();
  const sitterEmail = await sitter(theirs.request, `Vera${unique()}`, EVERY_DAY);
  const [{ id: sitterId }] = await query('select id from "user" where email = $1', [sitterEmail]);
  await owner(page.request);
  const { pets } = await (await page.request.get(`${API}/me/pets`)).json();
  const asked = await page.request.post(`${API}/me/bookings`, {
    headers: { origin },
    data: {
      sitterId,
      service: 'walks',
      from: day(3),
      to: day(3),
      petIds: [pets[0].id],
      message: null,
    },
  });
  const { id } = await asked.json();
  // Time travel: the walk was yesterday and it was paid, so the money is still held and a claim can be made.
  await query(
    "update booking set status = 'accepted', from_date = $2, to_date = $2 where id = $1",
    [id, day(-1)],
  );
  await query(
    `insert into payment (booking_id, status, amount_cents, fee_cents, payout_cents, reference)
     values ($1, 'held', 950, 143, 807, 'sim_' || $1)`,
    [id],
  );

  await page.goto(`/bookings/${id}`);
  await page.getByRole('button', { name: 'Ayuda con esta reserva' }).click();
  await page.getByRole('button', { name: 'Algo salió mal' }).click();
  await page.getByRole('radio', { name: 'No se presentó' }).click();
  await page
    .getByLabel('Cuenta qué ha pasado (mínimo 10 caracteres)')
    .fill('Nadie vino a por Toby a la hora acordada.');
  await page.getByRole('button', { name: 'Abrir disputa' }).click();
  await expect(page.getByText('La abriste tú')).toBeVisible();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Añadir foto' }).click();
  await (await chooser).setFiles({ name: 'puerta.png', mimeType: 'image/png', buffer: PICTURE });
  await expect(page.getByRole('button', { name: 'Ver foto 1 a tamaño completo' })).toBeVisible();
  await expect.poll(() => audit(page)).toEqual([]);

  const one = await panel(browser);
  await one.goto(`/admin/disputes/${id}`);
  await expect(one.getByText('Nadie vino a por Toby a la hora acordada.')).toBeVisible();
  await decide(
    one,
    'Devolver todo al dueño',
    'El cuidador no se presentó y no ha dado su versión.',
  );
  await expect(
    one.getByText('Se aplicará cuando acabe el plazo de revisión, salvo que alguien la pida.'),
  ).toBeVisible();
  await expect.poll(() => audit(one)).toEqual([]);

  // Who lost asks, once, for somebody else to look at it.
  const sitterPage = await theirs.newPage();
  await sitterPage.goto(`/bookings/${id}`);
  await sitterPage.getByRole('button', { name: 'Pedir una revisión' }).click();
  await expect(sitterPage.getByText(/^Otra persona del equipo lo está revisando/)).toBeVisible();
  await expect(sitterPage.getByRole('button', { name: 'Pedir una revisión' })).toHaveCount(0);

  // The person who decided first cannot decide the review.
  await one.reload();
  await expect(one.getByText(/^La primera decisión la tomaste tú/)).toBeVisible();

  const another = await panel(browser);
  await another.goto(`/admin/disputes/${id}`);
  await expect(another.getByText(/^Es una revisión/)).toBeVisible();
  await decide(
    another,
    'Devolver todo al dueño',
    'Revisado: no hay prueba de que fuera a recogerlo.',
  );
  await expect(another.getByText('Revisión (definitiva)')).toBeVisible();

  // The decision is final, the money goes back to the owner, and both see why.
  await expect
    .poll(
      async () => (await query('select status from payment where booking_id = $1', [id]))[0].status,
    )
    .toBe('refunded');
  await page.reload();
  await expect(page.getByText('Decisión definitiva')).toBeVisible();
  await expect(page.getByText('Revisado: no hay prueba de que fuera a recogerlo.')).toBeVisible();
  for (const other of [theirs, one.context(), another.context()]) await other.close();
});

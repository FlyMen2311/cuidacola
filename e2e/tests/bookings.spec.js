import { expect, test } from '@playwright/test';

import { API, audit, origin, owner, query, sitter } from './helpers.js';

const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];
const day = (days) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

test('my bookings say first what waits for me, and the number goes when it is done', async ({
  page,
  browser,
}) => {
  const desktop = page.viewportSize().width >= 1024;
  const group = (who, name) => who.getByRole('heading', { name, exact: true });
  const number = (who, count) =>
    who.getByRole(desktop ? 'link' : 'tab', { name: `Reservas ${count}`.trim(), exact: true });

  await owner(page.request);
  await page.goto('/bookings');
  // Nothing yet: how it works and where to start, and nothing that asks to pick from an empty list.
  await expect(page.getByText('Aún no tienes reservas')).toBeVisible();
  await expect(page.getByText('Cómo funciona')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Buscar cuidador' })).toBeVisible();
  await expect.poll(() => audit(page)).toEqual([]);

  const theirs = await (await browser.newContext()).newPage();
  const email = await sitter(theirs.request, 'Vera', EVERY_DAY);
  const [{ id: sitterId }] = await query('select id from "user" where email = $1', [email]);
  const { pets } = await (await page.request.get(`${API}/me/pets`)).json();
  const ask = async (days) => {
    const asked = await page.request.post(`${API}/me/bookings`, {
      headers: { origin },
      data: {
        sitterId,
        service: 'walks',
        from: day(days),
        to: day(days),
        petIds: [pets[0].id],
        message: null,
      },
    });
    expect(asked.ok()).toBe(true);
    return (await asked.json()).id;
  };
  const id = await ask(5);

  // The owner waits; the sitter is the one to answer.
  await page.goto('/bookings');
  await expect(group(page, 'Próximas')).toBeVisible();
  await expect(group(page, 'Te toca a ti')).toHaveCount(0);
  await expect(number(page, '')).toBeVisible();
  await theirs.goto('/bookings');
  await expect(group(theirs, 'Te toca a ti')).toBeVisible();
  await expect(number(theirs, 1)).toBeVisible();
  await expect.poll(() => audit(theirs)).toEqual([]);
  // On a desktop the booking is open beside the list, with its own button.
  const go = theirs.getByRole('button', { name: 'Ver y responder' });
  await expect(go).toHaveCount(desktop ? 0 : 1);
  if (!desktop) await go.click();
  await theirs.getByRole('button', { name: 'Aceptar', exact: true }).click();
  await expect(theirs.getByRole('button', { name: 'Aceptar', exact: true })).toHaveCount(0);
  // Before the owner pays, the sitter already knows what they will get.
  await theirs.getByRole('button', { name: /^Total: .*Sin pagar$/ }).click();
  await expect(
    theirs.getByText(/^Cuando el dueño pague, recibirás .* ya sin la comisión\.$/),
  ).toBeVisible();
  if (!desktop) await theirs.getByRole('button', { name: 'Volver' }).click();
  await expect(group(theirs, 'Próximas')).toBeVisible();
  await expect(group(theirs, 'Te toca a ti')).toHaveCount(0);
  await expect(number(theirs, '')).toBeVisible();

  // Coming back to the list is enough: it and the number say the same.
  const bar = desktop ? 'link' : 'tab';
  await page.getByRole(bar, { name: 'Cuenta' }).click();
  // On a desktop the account opens its first part beside its menu (spec 023).
  await expect(
    page.getByRole('heading', { name: desktop ? 'Editar perfil' : 'Tu perfil' }),
  ).toBeVisible();
  await page.getByRole(bar, { name: /^Reservas/ }).click();
  await expect(group(page, 'Te toca a ti')).toBeVisible();
  await expect(number(page, 1)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ver y pagar' })).toHaveCount(desktop ? 0 : 1);

  // Over and paid, and then with a dispute that the owner has to answer.
  await query('update booking set from_date = $2, to_date = $2 where id = $1', [id, day(-1)]);
  await query(
    `insert into payment (booking_id, status, amount_cents, fee_cents, payout_cents, reference)
     values ($1, 'held', 950, 143, 807, 'sim_' || $1)`,
    [id],
  );
  await page.reload();
  await expect(group(page, 'Anteriores')).toBeVisible();
  await expect(group(page, 'Te toca a ti')).toHaveCount(0);
  const disputed = await theirs.request.post(`${API}/me/bookings/${id}/dispute`, {
    headers: { origin },
    data: { reason: 'no_show', description: 'No había nadie en casa a la hora acordada.' },
  });
  expect(disputed.ok()).toBe(true);
  await page.reload();
  await expect(group(page, 'Te toca a ti')).toBeVisible();
  await expect(page.getByText('Disputa por contestar')).toBeVisible();
  await expect.poll(() => audit(page)).toEqual([]);

  // With two, only the first has the button.
  await theirs.request.put(`${API}/me/bookings/${await ask(7)}/status`, {
    headers: { origin },
    data: { status: 'accepted' },
  });
  await page.reload();
  await expect(page.getByText('Pendiente de pago').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Contestar a la disputa' })).toHaveCount(
    desktop ? 0 : 1,
  );
  await expect(page.getByRole('button', { name: 'Ver y pagar' })).toHaveCount(0);

  // Open, it says how it is and the one thing to do, one after the other.
  if (!desktop) await page.getByRole('button', { name: 'Contestar a la disputa' }).click();
  await expect(page.getByText('Vera ha abierto una disputa. Falta tu versión.')).toBeVisible();
  const rate = page.getByRole('button', { name: 'Valorar a Vera' });
  await expect(rate).toHaveCount(0);
  await page.getByLabel(/^Tu versión/).fill('Estuve en casa toda la tarde, esperando.');
  await page.getByRole('button', { name: 'Enviar mi versión' }).click();
  await expect(page.getByText('Cuidado terminado, con una disputa abierta.')).toBeVisible();
  await rate.click();
  // Like any choice, also with the space bar.
  await page.getByRole('radio', { name: '4 estrellas' }).focus();
  await page.keyboard.press('Space');
  await expect(page.getByRole('radio', { name: '4 estrellas' })).toBeChecked();
  await expect.poll(() => audit(page)).toEqual([]);
  await page.getByRole('button', { name: 'Enviar valoración' }).click();
  await expect(rate).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Escribir a Vera' })).toBeVisible();
  await page.getByRole('button', { name: /^Valoraciones\s*La tuya: 4$/ }).click();
  await expect(page.getByText('Se mostrará su valoración')).toBeVisible();

  // What goes wrong now and then is together, one tap away.
  const block = page.getByRole('button', { name: 'Bloquear a Vera' });
  await expect(block).toHaveCount(0);
  await page.getByRole('button', { name: 'Ayuda con esta reserva' }).click();
  await expect(block).toBeVisible();
  await expect(page.getByRole('button', { name: 'Denunciar un problema' })).toBeVisible();
  await expect.poll(() => audit(page)).toEqual([]);
  await theirs.context().close();
});

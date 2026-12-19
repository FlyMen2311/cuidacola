import { expect, test } from '@playwright/test';
import { API, origin, owner, sitter } from './helpers.js';
import { probe } from './probe.js';
import { unique } from './unique.js';

probe();

const day = (offset) => new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);

test('block someone from a booking and undo it from the account', async ({ page, playwright }) => {
  const name = `Bea${unique()}`;
  const theirs = await playwright.request.newContext();
  await sitter(theirs, name, [1, 2, 3, 4, 5, 6, 7]);
  await theirs.dispose();

  await owner(page.request);
  const mine = { headers: { origin } };
  const pets = await (await page.request.get(`${API}/me/pets`)).json();
  const found = await (
    await page.request.get(`${API}/sitters`, { params: { postalCode: '46006', radiusKm: 50 } })
  ).json();
  const sitterId = found.sitters.find((one) => one.firstName === name).id;
  const asked = await page.request.post(`${API}/me/bookings`, {
    ...mine,
    data: {
      sitterId,
      service: 'walks',
      from: day(3),
      to: day(3),
      petIds: [(pets.pets ?? pets)[0].id],
      message: null,
    },
  });
  const { id } = await asked.json();

  await page.goto(`/bookings/${id}`);
  await page.getByRole('button', { name: 'Ayuda con esta reserva' }).click();
  await page.getByRole('button', { name: `Bloquear a ${name}` }).click();
  await expect(page.getByText('No le avisamos')).toBeVisible();
  await page.getByRole('button', { name: 'Sí, bloquear' }).click();
  await expect(page.getByText(`Has bloqueado a ${name}`)).toBeVisible();

  await page.goto('/blocked');
  await expect(page.getByText(`${name} S.`)).toBeVisible();
  await page.getByRole('button', { name: 'Desbloquear' }).click();
  await expect(page.getByRole('heading', { name: 'Nadie bloqueado' })).toBeVisible();
});

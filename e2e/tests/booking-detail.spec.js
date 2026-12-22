import { expect, test } from '@playwright/test';

import { API, audit, origin, owner, PICTURE, query, sitter } from './helpers.js';

const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];
const day = (days) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

test('a booking shows each fact as a row and the money as a tag', async ({ page, browser }) => {
  await owner(page.request);
  const theirs = await browser.newContext();
  const email = await sitter(theirs.request, 'Vera', EVERY_DAY);
  const [{ id: sitterId }] = await query('select id from "user" where email = $1', [email]);

  const added = await page.request.post(`${API}/me/pets`, {
    headers: { origin },
    data: { name: 'Toby', species: 'dog', size: 'medium', birthYear: null, notes: null },
  });
  expect(added.ok()).toBe(true);
  const { pets } = await (await page.request.get(`${API}/me/pets`)).json();
  // Kira has a photo and Toby does not: each row shows the pet as the mockup does (spec 025, D2).
  const kira = pets.find((pet) => pet.name === 'Kira');
  const photo = await page.request.put(`${API}/me/pets/${kira.id}/photo`, {
    headers: { origin, 'content-type': 'image/png' },
    data: PICTURE,
  });
  expect(photo.ok()).toBe(true);

  const asked = await page.request.post(`${API}/me/bookings`, {
    headers: { origin },
    data: {
      sitterId,
      service: 'walks',
      from: day(5),
      to: day(6),
      petIds: pets.map((pet) => pet.id),
      message: null,
    },
  });
  expect(asked.ok()).toBe(true);
  const { id } = await asked.json();
  const [{ total_cents: total }] = await query('select total_cents from booking where id = $1', [
    id,
  ]);
  const fee = Math.round(total * 0.15);
  await query("update booking set status = 'accepted' where id = $1", [id]);
  await query(
    `insert into payment (booking_id, status, amount_cents, fee_cents, payout_cents, reference)
     values ($1, 'held', $2, $3, $4, 'sim_' || $1)`,
    [id, total, fee, total - fee],
  );

  await page.goto(`/bookings/${id}`);
  for (const label of ['Servicio', 'Fechas', 'Total']) {
    await expect(page.getByText(label, { exact: true })).toBeVisible();
  }
  await expect(page.getByText('Paseos', { exact: true })).toBeVisible();
  await expect(page.getByText('Mascota', { exact: true })).toHaveCount(2);
  for (const pet of pets) {
    await expect(page.getByText(pet.name, { exact: true })).toBeVisible();
  }
  const rows = page.getByTestId('detail-row');
  await expect(rows.filter({ hasText: 'Kira' }).getByRole('img', { name: 'Kira' })).toBeVisible();
  // Every row starts with the same round mark, an icon or the pet, so the text lines up.
  const marks = await page.getByTestId('detail-mark').evaluateAll((all) =>
    all.map((one) => {
      const box = one.getBoundingClientRect();
      return { x: Math.round(box.x), width: Math.round(box.width) };
    }),
  );
  expect(marks.length).toBeGreaterThanOrEqual(5);
  expect(new Set(marks.map((mark) => mark.x)).size).toBe(1);
  expect(new Set(marks.map((mark) => mark.width)).size).toBe(1);
  const tag = page.getByText('Pago retenido', { exact: true });
  await expect(tag).toBeVisible();
  await expect(tag.locator('..')).toHaveClass(/bg-sun-soft/);
  // The amount, right under its label like every other fact, with its tag beside it.
  const place = async (locator) => locator.boundingBox();
  const label = await place(page.getByText('Total', { exact: true }));
  const amount = await place(rows.filter({ hasText: 'Total' }).getByText(/\d+(,\d+)?\s€/));
  const badge = await place(tag.locator('..'));
  expect(amount.y - (label.y + label.height)).toBeLessThanOrEqual(6);
  expect(badge.x - (amount.x + amount.width)).toBeLessThanOrEqual(16);
  await expect.poll(() => audit(page)).toEqual([]);
  await theirs.close();
});

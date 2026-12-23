import { expect, test } from '@playwright/test';

import { API, audit, origin, query } from './helpers.js';
import { answered, panel } from './reviews.js';

test('lifting a suspension from a report asks for the reason, and keeps who and why', async ({
  page,
  playwright,
  browser,
}) => {
  const theirs = await playwright.request.newContext();
  const { id: booking, sitterId } = await answered(page.request, theirs);
  await theirs.dispose();
  const reported = await page.request.post(`${API}/me/bookings/${booking}/report`, {
    headers: { origin },
    data: { reason: 'harassment', details: 'Me escribió mensajes amenazantes.' },
  });
  expect(reported.status()).toBe(204);
  const [{ id }] = await query('select id from report where booking_id = $1', [booking]);

  const team = await panel(browser);
  const suspended = await team.request.put(`${API}/admin/reports/${id}/decision`, {
    headers: { origin },
    data: { outcome: 'suspension', reason: 'Hemos leído el chat y hay amenazas claras.' },
  });
  expect(suspended.status()).toBe(204);
  const record = () =>
    query(
      `select suspension_lift.reason, email from suspension_lift
       join suspension on suspension.id = suspension_id
       join "user" on "user".id = lifted_by where suspension.user_id = $1`,
      [sitterId],
    );

  await team.goto(`/admin/reports/${id}`);
  const lift = team.getByRole('button', { name: 'Levantar la suspensión' });
  const why = team.getByLabel('Por qué la levantas');
  // Pressing it only asks, and one can still step back.
  await lift.click();
  await expect(why).toBeVisible();
  await team.getByRole('button', { name: 'Cancelar' }).click();
  await expect(why).toHaveCount(0);

  await lift.click();
  await expect.poll(() => audit(team)).toEqual([]);
  await lift.click();
  await expect(team.getByText('Escribe el motivo: mínimo 20 caracteres')).toBeVisible();
  expect(await record()).toEqual([]);

  await why.fill('Ha aclarado lo que pasó y no hay más quejas.');
  await lift.click();
  await expect(lift).toHaveCount(0);
  const kept = await record();
  expect(kept).toHaveLength(1);
  expect(kept[0].reason).toBe('Ha aclarado lo que pasó y no hay más quejas.');
  expect(kept[0].email).toContain('e2e-team-');
  await team.context().close();
});

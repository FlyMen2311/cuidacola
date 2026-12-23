import { expect, test } from '@playwright/test';

import { API, audit, origin, query } from './helpers.js';
import { answered, panel } from './reviews.js';
import { unique } from './unique.js';

test.skip(({ isMobile }) => isMobile, 'the panel is only for a desktop');

/** One case of each kind in the panel, about the same finished booking. */
async function cases(page, playwright, team) {
  const theirs = await playwright.request.newContext();
  const { id: booking, sitterId } = await answered(page.request, theirs);
  await theirs.dispose();
  const reported = await page.request.post(`${API}/me/bookings/${booking}/report`, {
    headers: { origin },
    data: { reason: 'harassment', details: 'Me escribió mensajes amenazantes.' },
  });
  expect(reported.status()).toBe(204);
  const [{ id: report }] = await query('select id from report where booking_id = $1', [booking]);
  const suspended = await team.request.put(`${API}/admin/reports/${report}/decision`, {
    headers: { origin },
    data: { outcome: 'suspension', reason: 'Hemos leído el chat y hay amenazas claras.' },
  });
  expect(suspended.status()).toBe(204);

  const appeal = `e2e-${unique()}`;
  await query(
    `insert into appeal (id, suspension_id, statement)
     select $1, id, 'Fue un malentendido y lo puedo demostrar.' from suspension where user_id = $2`,
    [appeal, sitterId],
  );
  await query(
    `insert into dispute (booking_id, opened_by, reason, description, respond_by)
     select id, 'owner', 'no_show', 'Nadie vino a por Kira.', now() from booking where id = $1`,
    [booking],
  );
  const [{ id: review }] = await query(
    "select id from review where booking_id = $1 and direction = 'owner_to_sitter'",
    [booking],
  );
  const [{ id: reply }] = await query('select id from review_reply where review_id = $1', [review]);
  for (const [column, id] of [
    ['review_id', review],
    ['reply_id', reply],
    ['sitter_id', sitterId],
  ]) {
    await query(`insert into text_report (id, ${column}, reason) values ($1, $2, 'offensive')`, [
      `e2e-${unique()}`,
      id,
    ]);
  }
  return [
    `/admin/disputes/${booking}`,
    `/admin/reports/${report}`,
    `/admin/reviews/${review}`,
    `/admin/replies/${reply}`,
    `/admin/profiles/${sitterId}`,
    `/admin/appeals/${appeal}`,
  ];
}

const LISTS = ['/admin', '/admin/reports', '/admin/reviews', '/admin/profiles', '/admin/appeals'];

test('every screen of the panel is read aloud as it is written', async ({
  page,
  playwright,
  browser,
}) => {
  test.setTimeout(90_000);
  const team = await panel(browser);
  const files = await cases(page, playwright, team);
  const found = {};
  for (const path of [...LISTS, ...files]) {
    await team.goto(path);
    await expect(team.getByRole('tab', { selected: true })).toBeVisible();
    // Once the queue and the file are in, and still.
    await expect(team.getByRole('progressbar')).toHaveCount(0);
    await team.waitForTimeout(500);
    const violations = await audit(team);
    if (violations.length > 0) found[path] = violations;
  }
  expect(found).toEqual({});
  await team.context().close();
});

test('the tabs take one row and the open case ends where the bar ends', async ({
  page,
  playwright,
  browser,
}) => {
  test.setTimeout(90_000);
  const team = await panel(browser);
  const files = await cases(page, playwright, team);
  for (const width of [1280, 1440, 1920]) {
    await team.setViewportSize({ width, height: 900 });
    // The inside of the bar: `max-w-page` (1280 px) with 32 px on each side.
    const end = (width + 1280) / 2 - 32;
    for (const path of files) {
      await team.goto(path);
      const tabs = team.getByRole('tab');
      await expect(tabs).toHaveCount(5);
      const file = team.getByRole('region', { name: 'Ficha elegida' });
      const card = file.getByRole('heading').first();
      await expect(card).toBeVisible();
      const tops = await tabs.evaluateAll((all) => all.map((one) => one.getBoundingClientRect().y));
      expect(new Set(tops.map(Math.round)).size, `${path} at ${width}: rows of tabs`).toBe(1);
      const right = await file.evaluate((one) =>
        Math.max(
          ...[...one.querySelectorAll('.rounded-card')].map((c) => c.getBoundingClientRect().right),
        ),
      );
      expect(Math.round(right), `${path} at ${width}: end of the case`).toBe(end);
    }
  }
  // Deciding takes a button as wide as its text, not the whole card.
  await team.goto(files.find((path) => path.includes('/replies/')));
  const decide = team.getByRole('button', { name: 'Registrar decisión' });
  await expect(decide).toBeVisible();
  expect((await decide.boundingBox()).width).toBeLessThanOrEqual(360);
  await team.context().close();
});

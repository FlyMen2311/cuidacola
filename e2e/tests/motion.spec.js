// Spec 027, T003: what is chosen bounces, unless the person asked for less motion.
import { expect, test } from '@playwright/test';

import { API, origin, owner, query, sitter } from './helpers.js';

const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];
const day = (days) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

/** How much bigger than at rest the drawing gets in the second after `action`. */
async function swell(page, selector, action) {
  await page.evaluate((selector) => {
    const rest = document.querySelector(selector).getBoundingClientRect().width;
    window.__swell = new Promise((done) => {
      let biggest = 0;
      const end = performance.now() + 1200;
      const look = () => {
        const now = document.querySelector(selector)?.getBoundingClientRect().width ?? 0;
        biggest = Math.max(biggest, now / rest);
        if (performance.now() < end) requestAnimationFrame(look);
        else done(biggest);
      };
      look();
    });
  }, selector);
  await action();
  return page.evaluate(() => window.__swell);
}

/** A care that has ended and nobody has rated yet. */
async function finished(page, playwright) {
  const theirs = await playwright.request.newContext();
  const email = await sitter(theirs, 'Vera', EVERY_DAY);
  await theirs.dispose();
  const [{ id: sitterId }] = await query('select id from "user" where email = $1', [email]);
  await owner(page.request);
  const { pets } = await (await page.request.get(`${API}/me/pets`)).json();
  const booking = await page.request.post(`${API}/me/bookings`, {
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
  const { id } = await booking.json();
  await query(
    "update booking set status = 'accepted', from_date = $2, to_date = $2 where id = $1",
    [id, day(-2)],
  );
  await query(
    `insert into payment (booking_id, status, amount_cents, fee_cents, payout_cents, reference)
     values ($1, 'released', 950, 143, 807, 'sim_' || $1)`,
    [id],
  );
  return id;
}

for (const reduced of [false, true]) {
  const how = reduced ? 'stays still with «reduce motion»' : 'bounces';

  test(`the drawing of the species that is chosen ${how}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
    await owner(page.request);
    await page.goto('/pet');
    const cat = page.getByRole('radio', { name: 'Gato' });
    await expect(cat).toBeVisible();
    const grew = await swell(page, '[role="radio"][aria-label="Gato"] svg', () => cat.click());
    await expect(cat).toBeChecked();
    if (reduced) expect(grew).toBeLessThan(1.03);
    else expect(grew).toBeGreaterThan(1.07);
  });

  test(`the star that is tapped ${how}`, async ({ page, playwright }) => {
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
    const id = await finished(page, playwright);
    await page.goto(`/bookings/${id}`);
    await page.getByRole('button', { name: 'Valorar a Vera' }).click();
    const four = page.getByRole('radio', { name: '4 estrellas' });
    await expect(four).toBeVisible();
    const grew = await swell(page, '[role="radio"][aria-label="4 estrellas"] svg', () =>
      four.click(),
    );
    await expect(four).toBeChecked();
    if (reduced) expect(grew).toBeLessThan(1.03);
    else expect(grew).toBeGreaterThan(1.07);
  });
}

// Spec 027, T004: the total and the status of a booking change in sight.
/** How far down the line that says `text` moves in the second after `action`. */
async function travel(page, text, action) {
  await page.evaluate((text) => {
    window.__travel = new Promise((done) => {
      const ys = [];
      const end = performance.now() + 1200;
      const look = () => {
        const line = [...document.querySelectorAll('div, span')].find(
          (one) =>
            !one.childElementCount &&
            // Money is written with a space that does not break.
            one.textContent.replace(/\s/g, ' ') === text &&
            one.offsetParent !== null,
        );
        if (line) ys.push(line.getBoundingClientRect().y);
        if (performance.now() < end) requestAnimationFrame(look);
        else done(ys.length ? Math.max(...ys) - Math.min(...ys) : -1);
      };
      look();
    });
  }, text);
  await action();
  return page.evaluate(() => window.__travel);
}

for (const reduced of [false, true]) {
  test(`a new total ${reduced ? 'just changes with «reduce motion»' : 'comes in moving'}`, async ({
    page,
    playwright,
    isMobile,
  }) => {
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
    const theirs = await playwright.request.newContext();
    const email = await sitter(theirs, 'Vera', EVERY_DAY);
    await theirs.dispose();
    const [{ id }] = await query('select id from "user" where email = $1', [email]);
    await owner(page.request);
    await page.goto(`/book?sitter=${id}`);
    await page.getByRole('button', { name: 'Mes siguiente' }).click();
    await page.getByRole('button', { name: /, 10 de / }).click();
    const [first, then] = isMobile ? ['Total: 9,50 €', 'Total: 28,50 €'] : ['9,50 €', '28,50 €'];
    await expect(page.getByText(first, { exact: true })).toBeVisible();
    const moved = await travel(page, then, () =>
      page.getByRole('button', { name: /, 12 de / }).click(),
    );
    await expect(page.getByText(then, { exact: true })).toBeVisible();
    // -1 would mean that the line was never found, which proves nothing either way.
    expect(moved).toBeGreaterThanOrEqual(0);
    if (reduced) expect(moved).toBeLessThan(2);
    else expect(moved).toBeGreaterThan(5);
  });

  test(`the status of a booking ${reduced ? 'just changes with «reduce motion»' : 'bounces when it changes'}`, async ({
    page,
    playwright,
  }) => {
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
    const email = await sitter(page.request, 'Vera', EVERY_DAY);
    const [{ id: sitterId }] = await query('select id from "user" where email = $1', [email]);
    const theirs = await playwright.request.newContext();
    await owner(theirs);
    const { pets } = await (await theirs.get(`${API}/me/pets`)).json();
    const booking = await theirs.post(`${API}/me/bookings`, {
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
    const { id } = await booking.json();
    await theirs.dispose();
    await page.goto(`/bookings/${id}`);
    // A desktop shows it twice: by what to do and in the details.
    const tag = page.getByTestId('status-tag').filter({ visible: true }).first();
    await expect(tag).toHaveText('Pendiente');
    await page.evaluate(() => {
      window.__grew = new Promise((done) => {
        let biggest = 0;
        const end = performance.now() + 2500;
        const look = () => {
          for (const one of document.querySelectorAll('[data-testid="status-tag"]'))
            if (one.offsetWidth)
              biggest = Math.max(biggest, one.getBoundingClientRect().width / one.offsetWidth);
          if (performance.now() < end) requestAnimationFrame(look);
          else done(biggest);
        };
        look();
      });
    });
    await page.getByRole('button', { name: 'Aceptar', exact: true }).click();
    await expect(tag).toHaveText('Pendiente de pago');
    const grew = await page.evaluate(() => window.__grew);
    if (reduced) expect(grew).toBeLessThan(1.03);
    else expect(grew).toBeGreaterThan(1.07);
  });
}

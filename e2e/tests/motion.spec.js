// Spec 027, T003: what is chosen bounces, unless the person asked for less motion.
import { expect, test } from '@playwright/test';

import { API, origin, owner, PICTURE, query, sitter } from './helpers.js';
import { unique } from './unique.js';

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

// Spec 027, T005: the photos of a home come in one after another and an empty list floats.
/** Records the faintest the first photo of a home is ever seen, from the moment it is on the page. */
async function watchFirstPhoto(page) {
  await page.addInitScript(() => {
    const look = () => {
      let one = document.querySelector('[role="button"][aria-label^="Foto 1 de 3"]');
      if (one) {
        let seen = 1;
        for (; one; one = one.parentElement) seen *= Number(getComputedStyle(one).opacity);
        window.__faintest = Math.min(window.__faintest ?? 1, seen);
      }
      requestAnimationFrame(look);
    };
    look();
  });
}

/** A sitter with three photos of their home, and the name their card has in the search. */
async function withPhotos(playwright) {
  const theirs = await playwright.request.newContext();
  const name = `Luz${unique().replace(/[^a-z]/g, '')}`;
  const email = await sitter(theirs, name, EVERY_DAY);
  for (let n = 0; n < 3; n += 1) {
    const added = await theirs.post(`${API}/me/gallery`, {
      headers: { origin, 'content-type': 'image/png' },
      data: PICTURE,
    });
    expect(added.status()).toBe(201);
  }
  await theirs.dispose();
  const [{ id }] = await query('select id from "user" where email = $1', [email]);
  return { id, name };
}

async function seenAfterAWhile(page) {
  await expect(page.getByRole('button', { name: /^Foto 1 de 3/ })).toBeVisible();
  await page.evaluate(() => new Promise((done) => setTimeout(done, 1500)));
  return page.evaluate(() => window.__faintest);
}

test('the photo that comes with the page of a sitter is never taken away again', async ({
  page,
  playwright,
}) => {
  const { id } = await withPhotos(playwright);
  await watchFirstPhoto(page);
  await page.goto(`/sitters/${id}`);
  expect(await seenAfterAWhile(page)).toBeGreaterThan(0.95);
});

for (const reduced of [false, true]) {
  test(`reached from the search, the photos ${reduced ? 'are just there with «reduce motion»' : 'come in'}`, async ({
    page,
    playwright,
  }) => {
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
    const { name } = await withPhotos(playwright);
    await watchFirstPhoto(page);
    await page.goto('/search');
    // On a desktop the layout settles right after the page loads, and that can drop what was typed.
    await expect(async () => {
      await page.getByLabel('Tu código postal').fill('46006');
      await page.getByRole('button', { name: 'Buscar' }).click();
      await expect(page.getByRole('button', { name: `${name} S.` })).toBeVisible({ timeout: 2000 });
    }).toPass();
    await page.getByRole('button', { name: `${name} S.` }).click();
    const faintest = await seenAfterAWhile(page);
    if (reduced) expect(faintest).toBeGreaterThan(0.95);
    else expect(faintest).toBeLessThan(0.7);
  });

  test(`the drawing of an empty list ${reduced ? 'stays still with «reduce motion»' : 'floats'}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
    await owner(page.request);
    await page.goto('/bookings');
    const mark = page.getByTestId('empty-mark').filter({ visible: true });
    await expect(mark).toBeVisible();
    // Once the card has risen into place, only the floating is left.
    await page.evaluate(() => new Promise((done) => setTimeout(done, 1200)));
    const moved = await mark.evaluate(
      (one) =>
        new Promise((done) => {
          const ys = [];
          // It takes two seconds each way: any window this long sees a good part of one.
          const end = performance.now() + 2500;
          const look = () => {
            ys.push(one.getBoundingClientRect().y);
            if (performance.now() < end) requestAnimationFrame(look);
            else done(Math.max(...ys) - Math.min(...ys));
          };
          look();
        }),
    );
    if (reduced) expect(moved).toBeLessThan(1);
    else expect(moved).toBeGreaterThan(2);
  });
}

test('the pill of the bottom bar goes to its tab without leaving the screen, in 400 ms', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'the bottom bar is for phones');
  await owner(page.request);
  await page.goto('/search?postalCode=46006&service=walks');
  await expect(page.getByRole('tab', { name: 'Explorar' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  // From the first tab to the last one, which is the longest way and the one next to the edge.
  const way = await page.evaluate(async () => {
    const seen = [];
    const start = performance.now();
    [...document.querySelectorAll('[role=tab]')].at(-1).click();
    while (performance.now() - start < 3000) {
      await new Promise(requestAnimationFrame);
      const list = [...document.querySelectorAll('[role=tablist]')].find((one) => one.offsetWidth);
      const pill = list?.firstElementChild.firstElementChild?.getBoundingClientRect();
      if (pill?.width) seen.push({ at: performance.now() - start, right: pill.right });
    }
    const rest = seen.at(-1).right;
    const moves = seen.filter((one, i) => i > 0 && Math.abs(one.right - seen[i - 1].right) > 0.1);
    const off = seen.filter((one) => Math.abs(one.right - rest) > 3);
    return {
      furthest: Math.max(...seen.map((one) => one.right)),
      took: off.at(-1).at - moves[0].at,
      screen: innerWidth,
    };
  });
  expect(way.furthest).toBeLessThanOrEqual(way.screen);
  // 400 ms, and what a busy computer may add.
  expect(way.took).toBeLessThan(600);
});

test('the check of a sent request springs in and stays still', async ({ page, playwright }) => {
  const id = await finished(page, playwright);
  await query('delete from payment where booking_id = $1', [id]);
  await query(
    "update booking set status = 'requested', from_date = $2, to_date = $2 where id = $1",
    [id, day(3)],
  );
  // Against its card, which comes in with a zoom of its own.
  await page.addInitScript(() => {
    window.__check = [];
    const look = () => {
      const card = [...document.querySelectorAll('[role=alert]')].find((one) =>
        one.textContent.includes('¡Solicitud enviada!'),
      );
      const check = card?.querySelector('svg')?.parentElement.getBoundingClientRect();
      if (check?.width) {
        const size = check.width / card.getBoundingClientRect().width;
        window.__check.push({ at: performance.now(), size });
      }
      requestAnimationFrame(look);
    };
    look();
  });
  await page.goto(`/bookings/${id}?sent=1`);
  await expect(page.getByText('¡Solicitud enviada!')).toBeVisible();
  await page.waitForTimeout(2500);
  const seen = await page.evaluate(() => window.__check);
  const rest = seen.at(-1).size;
  const moving = seen.filter((one) => Math.abs(one.size / rest - 1) > 0.03);
  expect(Math.max(...seen.map((one) => one.size)) / rest).toBeLessThan(1.2);
  expect(moving.at(-1).at - seen[0].at).toBeLessThan(700);
});

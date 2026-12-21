import { expect, test } from '@playwright/test';

import { API, origin, owner, sitter } from './helpers.js';
import { answered } from './reviews.js';
import { unique } from './unique.js';

// Spec 023, story 2: on a desktop the content starts where the logo of the top bar starts, and what
// has a column beside it ends where the bar ends, at every width, so that nothing jumps from one
// screen to the next. The bar is as wide as `max-w-page` (1280 px) with 32 px on each side.
const WIDTHS = [1280, 1440, 1920, 2560];
const PAGE = 1280;
const PADDING = 32;

/** Where the inside of the top bar starts and ends at this width. */
const bar = (width) => {
  const left = (width - Math.min(width, PAGE)) / 2 + PADDING;
  return { left, right: left + Math.min(width, PAGE) - 2 * PADDING };
};

/**
 * The leftmost and rightmost edges of what is drawn under the bar: boxes with a background,
 * pictures and headings, but not the page itself, which is as wide as the window.
 */
const edges = (page) =>
  page.evaluate(() => {
    const width = window.innerWidth;
    let left = Number.POSITIVE_INFINITY;
    let right = 0;
    for (const element of document.querySelectorAll('body *')) {
      const box = element.getBoundingClientRect();
      if (box.top < 72 || box.width === 0 || box.height === 0 || box.width > width * 0.9) continue;
      const style = getComputedStyle(element);
      if (style.visibility === 'hidden' || Number(style.opacity) === 0) continue;
      const drawn =
        style.backgroundColor !== 'rgba(0, 0, 0, 0)' ||
        element.tagName === 'IMG' ||
        element.getAttribute('role') === 'heading';
      if (!drawn || element.closest('[aria-hidden="true"]')) continue;
      // What sticks out of a box that clips it is not seen: the circles of a green header.
      let from = box.left;
      let to = box.right;
      for (let up = element.parentElement; up; up = up.parentElement) {
        if (getComputedStyle(up).overflowX === 'visible') continue;
        const clip = up.getBoundingClientRect();
        from = Math.max(from, clip.left);
        to = Math.min(to, clip.right);
      }
      if (to <= from) continue;
      left = Math.min(left, from);
      right = Math.max(right, to);
    }
    return {
      left: Math.round(left),
      right: Math.round(right),
      scroll: document.documentElement.scrollWidth,
    };
  });

test('the content lines up with the top bar at every width', async ({
  page,
  playwright,
  isMobile,
}) => {
  test.skip(isMobile, 'the top bar is for desktops');
  test.slow();
  const name = `Vera${unique()}`;
  const theirs = await playwright.request.newContext();
  await sitter(theirs, name, [1, 2, 3, 4, 5, 6, 7]);
  await theirs.dispose();
  await owner(page.request);
  const found = await (
    await page.request.get(`${API}/sitters`, { params: { postalCode: '46006', radiusKm: 50 } })
  ).json();
  const sitterId = found.sitters.find((one) => one.firstName === name).id;
  // An open booking has its list beside it, so it fills the bar too.
  const { pets } = await (await page.request.get(`${API}/me/pets`)).json();
  const day = new Date(Date.now() + 9 * 86_400_000).toISOString().slice(0, 10);
  const asked = await page.request.post(`${API}/me/bookings`, {
    headers: { origin },
    data: { sitterId, service: 'walks', from: day, to: day, petIds: [pets[0].id], message: null },
  });
  expect(asked.ok()).toBe(true);
  const { id: bookingId } = await asked.json();

  // What has a column beside it fills the bar; a part of the account keeps the width of its form (R3).
  const screens = [
    { path: '/profile', heading: 'Editar perfil', full: true },
    { path: `/bookings/${bookingId}`, heading: 'Mis reservas', full: true },
    { path: `/book?sitter=${sitterId}`, heading: `Reservar con ${name}`, full: true },
    { path: `/sitters/${sitterId}`, heading: `${name} S.`, full: true },
  ];

  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    const expected = bar(width);
    for (const screen of screens) {
      await page.goto(screen.path);
      await expect(page.getByRole('heading', { name: screen.heading, exact: true })).toBeVisible();
      const logo = await page.getByRole('link', { name: 'Cuidacola' }).boundingBox();
      expect(Math.round(logo.x), 'the logo starts the bar').toBe(expected.left);
      await expect
        .poll(() => edges(page), { message: `${screen.path} at ${width} px` })
        .toMatchObject({
          left: expected.left,
          ...(screen.full ? { right: expected.right } : {}),
          // R4: nothing scrolls sideways.
          scroll: width,
        });
    }
  }
});

test('the chat of a booking lines up with the top bar too', async ({
  page,
  playwright,
  isMobile,
}) => {
  test.skip(isMobile, 'the top bar is for desktops');
  test.slow();
  const sitterSide = await playwright.request.newContext();
  const { id } = await answered(page.request, sitterSide);
  await sitterSide.dispose();

  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    const expected = bar(width);
    await page.goto(`/chat?booking=${id}`);
    await expect(page.getByRole('textbox')).toBeVisible();
    await expect
      .poll(() => edges(page), { message: `the chat at ${width} px` })
      .toMatchObject({ left: expected.left, right: expected.right, scroll: width });
    // The box to write in starts where the card above it starts.
    const box = await page.getByRole('textbox').boundingBox();
    expect(Math.round(box.x), `the box to write in at ${width} px`).toBe(expected.left);
  }
});

test('the lists of the account reach the end of the top bar', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the top bar is for desktops');
  test.slow();
  await owner(page.request);
  // Spec 024, T001: a list of the account is as wide as what is left of the bar beside the menu, not the
  // width of a form (D1, D2). What holds the list (the last box of the main column; the first is its title) ends where the bar ends.
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    const expected = bar(width);
    for (const [path, heading] of [
      ['/pets', 'Tus mascotas'],
      ['/data', 'Mis datos'],
      ['/blocked', 'Personas bloqueadas'],
    ]) {
      await page.goto(path);
      await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
      await expect
        .poll(
          () =>
            page.evaluate(() => {
              const main = document.querySelector('[role="main"]');
              return Math.round(main.lastElementChild.getBoundingClientRect().right);
            }),
          { message: `${path} at ${width} px` },
        )
        .toBe(expected.right);
    }
  }
});

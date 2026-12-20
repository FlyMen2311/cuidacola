import { expect, test } from '@playwright/test';

import { API, origin, owner, query, sitter } from './helpers.js';

const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];
const day = (days) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

/** The button, its width and how much room is left on each side of the card that holds it. */
async function place(button) {
  return button.evaluate((element) => {
    const box = element.getBoundingClientRect();
    let card = element.parentElement;
    while (card && !/\brounded-card\b/.test(card.className)) card = card.parentElement;
    const outer = (card ?? element.parentElement).getBoundingClientRect();
    return {
      width: box.width,
      left: box.left - outer.left,
      right: outer.right - box.right,
      top: box.top,
      bottom: box.bottom,
    };
  });
}

async function expectMainAction(button) {
  await expect(button).toBeVisible();
  const box = await place(button);
  expect(box.width).toBeGreaterThanOrEqual(199.5);
  expect(box.width).toBeLessThanOrEqual(360);
  // At the right of its card, not stretched from edge to edge.
  expect(box.left).toBeGreaterThan(box.right + 20);
}

async function fontSize(heading) {
  await expect(heading).toBeVisible();
  return heading.evaluate((element) => Number.parseFloat(getComputedStyle(element).fontSize));
}

test('on a desktop the main actions keep their width and the page title grows', async ({
  page,
  playwright,
  isMobile,
}) => {
  test.skip(isMobile, 'the order of the buttons is for desktops');

  const theirs = await playwright.request.newContext();
  const email = await sitter(theirs, 'Vera', EVERY_DAY);
  await theirs.dispose();
  const [{ id: sitterId }] = await query('select id from "user" where email = $1', [email]);
  await owner(page.request);
  const { pets } = await (await page.request.get(`${API}/me/pets`)).json();
  const asked = await page.request.post(`${API}/me/bookings`, {
    headers: { origin },
    data: {
      sitterId,
      service: 'walks',
      from: day(5),
      to: day(5),
      petIds: [pets[0].id],
      message: null,
    },
  });
  expect(asked.ok()).toBe(true);
  const { id: bookingId } = await asked.json();

  await page.goto('/');
  await expectMainAction(page.getByRole('button', { name: 'Buscar cuidador' }));

  await page.goto('/search');
  expect(await fontSize(page.getByRole('heading', { name: 'Busca cuidador' }))).toBe(32);
  await expectMainAction(page.getByRole('button', { name: 'Buscar', exact: true }));
  const more = await page.getByRole('button', { name: 'Más filtros' }).boundingBox();
  const go = await page.getByRole('button', { name: 'Buscar', exact: true }).boundingBox();
  expect(more.x + more.width).toBeLessThanOrEqual(go.x);
  expect(Math.abs(more.y + more.height / 2 - (go.y + go.height / 2))).toBeLessThan(4);

  await page.goto(`/sitters/${sitterId}`);
  expect(await fontSize(page.getByRole('heading', { name: 'Vera S.', exact: true }))).toBe(32);
  await expectMainAction(page.getByRole('button', { name: 'Pedir reserva' }));

  await page.goto(`/book?sitter=${sitterId}`);
  expect(await fontSize(page.getByRole('heading', { name: 'Reservar con Vera' }))).toBe(32);
  await expectMainAction(page.getByRole('button', { name: 'Enviar solicitud' }));

  await page.goto(`/bookings/${bookingId}`);
  expect(await fontSize(page.getByRole('heading', { name: 'Mis reservas' }))).toBe(32);
  await expectMainAction(page.getByRole('button', { name: 'Escribir a Vera' }));
});

test('on a phone the actions stay full width, one under the other', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'the stacked actions are for phones');

  await page.goto('/');
  const home = await place(page.getByRole('button', { name: 'Buscar cuidador' }));
  expect(home.width).toBeGreaterThan(300);
  expect(Math.abs(home.left - home.right)).toBeLessThan(2);

  await page.goto('/search');
  const go = await place(page.getByRole('button', { name: 'Buscar', exact: true }));
  const more = await place(page.getByRole('button', { name: 'Más filtros' }));
  expect(go.width).toBeGreaterThan(300);
  expect(Math.abs(go.width - more.width)).toBeLessThan(2);
  expect(Math.abs(go.left - go.right)).toBeLessThan(2);
  expect(Math.abs(more.left - more.right)).toBeLessThan(2);
  expect(Math.max(go.top, more.top)).toBeGreaterThanOrEqual(Math.min(go.bottom, more.bottom));
});

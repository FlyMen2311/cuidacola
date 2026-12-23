import { expect, test } from '@playwright/test';
import { API, audit, origin, owner, sitter } from './helpers.js';
import { unique } from './unique.js';

const day = (offset) => new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);

/** A booking of a new owner with a new sitter, and the sitter's first name. */
async function booking(page, playwright) {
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

  return { id, name };
}

test('block someone from a booking and undo it from the account', async ({ page, playwright }) => {
  const { id, name } = await booking(page, playwright);
  await page.goto(`/bookings/${id}`);
  await page.getByRole('button', { name: 'Ayuda con esta reserva' }).click();
  await page.getByRole('button', { name: `Bloquear a ${name}` }).click();
  await expect(page.getByText('No le avisamos')).toBeVisible();
  await page.getByRole('button', { name: 'Sí, bloquear' }).click();
  await expect(page.getByText(`Has bloqueado a ${name}`)).toBeVisible();

  await page.goto('/blocked');
  await expect(page.getByText(`${name} S.`)).toBeVisible();
  // Since when, as the card says it (spec 024, D12).
  const today = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long' }).format(
    new Date(),
  );
  await expect(page.getByText(`Desde el ${today}`)).toBeVisible();
  await audit(page);
  await page.getByRole('button', { name: 'Desbloquear' }).click();
  await expect(page.getByRole('heading', { name: 'Nadie bloqueado' })).toBeVisible();
});

test('a button pressed while the fold opens is not moved away from the pointer', async ({
  page,
  playwright,
}) => {
  const { id, name } = await booking(page, playwright);
  await page.goto(`/bookings/${id}`);
  await page.getByRole('button', { name: 'Ayuda con esta reserva' }).click();
  // Pressed at once, while the fold is still opening: the press gives it the focus, and the browser
  // used to scroll the box that was opening to show it, so the release landed on something else.
  const button = page.getByRole('button', { name: `Bloquear a ${name}` });
  await button.focus();
  const moved = await button.evaluate((node) => {
    const scrolled = [];
    for (let one = node.parentElement; one; one = one.parentElement) {
      // The page itself may scroll to show it: on a phone it is a box of its own, which the person moves.
      const page = one === document.scrollingElement || getComputedStyle(one).overflowY === 'auto';
      if (one.scrollTop > 0 && !page) scrolled.push(one.scrollTop);
    }
    return scrolled;
  });
  expect(moved).toEqual([]);
});

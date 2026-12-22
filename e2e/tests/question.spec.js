// Spec 034: a question that takes the place of a button is where a screen reader goes, and back when it is left.
import { expect, test } from '@playwright/test';

import { API, audit, owner, query } from './helpers.js';
import { answered } from './reviews.js';

const day = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
const focused = (page) => page.locator(':focus');

/** With the keyboard: opens the question, checks that it is heard and that nothing is confirmed, and goes back. */
const ask = async (page, { opens, says, back }) => {
  const button = page.getByRole('button', { name: opens, exact: true });
  await button.focus();
  await page.keyboard.press('Enter');
  const question = page.getByRole('group', { name: says });
  await expect(question).toBeFocused();
  await expect(question).toBeInViewport();
  // Twice by mistake: it confirms nothing.
  await page.keyboard.press('Enter');
  await expect(question).toBeFocused();
  await expect.poll(() => audit(page)).toEqual([]);
  if (!back) return;
  await page.getByRole('button', { name: back, exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(button).toBeFocused();
};

const booked = async (page, playwright) => {
  const theirs = await playwright.request.newContext();
  const { id } = await answered(page.request, theirs);
  await theirs.dispose();
  await query("update payment set status = 'held' where booking_id = $1", [id]);
  await query(
    "update booking set status = 'accepted', from_date = $2, to_date = $2 where id = $1",
    [id, day(20)],
  );
  await page.goto(`/bookings/${id}`);
  await page.getByRole('button', { name: 'Ayuda con esta reserva' }).click();
};

test('cancelling a booking says what happens with the money', async ({ page, playwright }) => {
  await booked(page, playwright);
  await ask(page, {
    opens: 'Cancelar reserva',
    says: /¿Cancelar esta reserva\?.*9,50/,
    back: 'No cancelar',
  });
  await page.getByRole('button', { name: 'Cancelar reserva' }).click();
  await page.getByRole('button', { name: 'Sí, cancelar' }).click();
  // The section is gone: what is heard is how the booking is now.
  await expect(focused(page)).toContainText('Cancelada');
});

test('blocking and reporting', async ({ page, playwright }) => {
  await booked(page, playwright);
  await ask(page, { opens: 'Denunciar un problema', says: 'Denunciar un problema' });
  await ask(page, { opens: 'Bloquear a Vera', says: /Vera.*No le avisamos/, back: 'Ahora no' });
  await page.getByRole('button', { name: 'Bloquear a Vera' }).click();
  await page.getByRole('button', { name: 'Sí, bloquear' }).click();
  await expect(focused(page)).toContainText('Has bloqueado a Vera');
});

test('deleting a pet, and the account', async ({ page }) => {
  await owner(page.request);
  const { pets } = await (await page.request.get(`${API}/me/pets`)).json();
  await page.goto(`/pet?id=${pets[0].id}`);
  await ask(page, { opens: 'Borrar mascota', says: 'Borrar mascota', back: 'Cancelar' });
  await page.goto('/data');
  await ask(page, {
    opens: 'Borrar mi cuenta',
    says: /No se puede deshacer.*escribe tu contraseña/,
    back: 'Cancelar',
  });
});

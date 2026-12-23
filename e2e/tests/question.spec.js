// Spec 034: a question that takes the place of a button is where a screen reader goes, and back when it is left.
import { expect, test } from '@playwright/test';

import { API, audit, origin, owner, PICTURE, query, sitter } from './helpers.js';
import { answered, panel } from './reviews.js';

const day = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
const focused = (page) => page.locator(':focus');

/** With the keyboard: opens the question, checks that it is heard and that nothing is confirmed, and goes back. */
const ask = async (page, { opens, says, back, title }) => {
  const button = page.getByRole('button', { name: opens, exact: true });
  await button.focus();
  await page.keyboard.press('Enter');
  const question = page.getByRole('group', { name: says });
  await expect(question).toBeFocused();
  await expect(question).toBeInViewport();
  // Its title is one for a screen reader too (spec 035).
  if (title) await expect(question.getByRole('heading', { name: title, level: 2 })).toBeVisible();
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
    title: '¿Cancelar esta reserva?',
  });
  await page.getByRole('button', { name: 'Cancelar reserva' }).click();
  await page.getByRole('button', { name: 'Sí, cancelar' }).click();
  // The section is gone: what is heard is how the booking is now.
  await expect(focused(page)).toContainText('Cancelada');
});

test('blocking and reporting', async ({ page, playwright }) => {
  await booked(page, playwright);
  await ask(page, {
    opens: 'Denunciar un problema',
    says: 'Denunciar un problema',
    title: 'Denunciar un problema',
  });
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

test('a photo of the home', async ({ page }) => {
  await sitter(page.request, 'Vera');
  const added = await page.request.post(`${API}/me/gallery`, {
    headers: { origin, 'content-type': 'image/png' },
    data: PICTURE,
  });
  expect(added.ok()).toBe(true);
  await page.goto('/gallery');
  await page.getByRole('button', { name: 'Foto 1 de 1' }).click();
  await ask(page, { opens: 'Quitar', says: 'Quitar', back: 'Cancelar' });
});

test('a dispute, and the decision of the team about it', async ({ page, playwright, browser }) => {
  const theirs = await playwright.request.newContext();
  const { id } = await answered(page.request, theirs);
  await theirs.dispose();
  await query("update payment set status = 'held' where booking_id = $1", [id]);
  await query('update booking set from_date = $2, to_date = $2 where id = $1', [id, day(-1)]);
  await page.goto(`/bookings/${id}`);
  await page.getByRole('button', { name: 'Ayuda con esta reserva' }).click();
  await ask(page, {
    opens: 'Algo salió mal',
    says: /Abrir una disputa.*El dinero queda retenido/,
    back: 'Ahora no',
  });
  await page.getByRole('button', { name: 'Algo salió mal' }).click();
  await page.getByRole('radio', { name: 'No se presentó' }).click();
  await page.getByLabel(/^Cuenta qué ha pasado/).fill('Nadie vino a por Toby a la hora acordada.');
  await page.getByRole('button', { name: 'Abrir disputa' }).click();
  await expect(page.getByText('La abriste tú')).toBeVisible();
  await expect(focused(page)).toContainText('La abriste tú');

  const team = await panel(browser);
  await team.goto(`/admin/disputes/${id}`);
  await team.getByRole('radio', { name: 'Devolver todo al dueño' }).click();
  await team.getByLabel(/^Motivo de la decisión/).fill('No fue nadie, y lo confirma el chat.');
  await ask(team, {
    opens: 'Decidir',
    says: /Devolver todo al dueño.*no se puede deshacer/,
    back: 'Todavía no',
  });
  await team.context().close();
});

test('the decisions of the team about a person', async ({ page, playwright, browser }) => {
  const theirs = await playwright.request.newContext();
  const { id: booking, sitterId } = await answered(page.request, theirs);
  await theirs.dispose();
  const reported = await page.request.post(`${API}/me/bookings/${booking}/report`, {
    headers: { origin },
    data: { reason: 'harassment', details: 'Me escribió mensajes amenazantes.' },
  });
  expect(reported.status()).toBe(204);
  const [{ id }] = await query('select id from report where booking_id = $1', [booking]);
  const reason = 'Hemos leído el chat y hay amenazas claras.';

  const team = await panel(browser);
  await team.goto(`/admin/reports/${id}`);
  await team.getByRole('radio', { name: 'Suspender la cuenta' }).click();
  await team.getByLabel(/^Motivo/).fill(reason);
  await ask(team, {
    opens: 'Registrar decisión',
    says: /Vas a registrar: Suspender la cuenta/,
    back: 'Revisar otra vez',
  });
  await team.getByRole('button', { name: 'Registrar decisión' }).click();
  await team.getByRole('button', { name: 'Sí, registrar' }).click();
  // Decided: the form is gone, and the focus is not left nowhere.
  const lift = team.getByRole('button', { name: 'Levantar la suspensión' });
  await expect(lift).toBeVisible();
  await expect(focused(team)).toHaveCount(1);

  // This one asks for words: it leads to where they are written.
  await lift.click();
  await expect(team.getByLabel('Por qué la levantas')).toBeFocused();
  await team.getByRole('button', { name: 'Cancelar' }).click();
  await expect(lift).toBeFocused();

  const [{ id: suspension }] = await query('select id from suspension where user_id = $1', [
    sitterId,
  ]);
  const review = `e2e-${suspension}`;
  await query('insert into appeal (id, suspension_id, statement) values ($1, $2, $3)', [
    review,
    suspension,
    'No escribí esos mensajes.',
  ]);
  const another = await panel(browser);
  await another.goto(`/admin/appeals/${review}`);
  await another.getByRole('radio', { name: 'Mantener la suspensión' }).click();
  await another.getByLabel(/^Motivo/).fill(reason);
  await ask(another, {
    opens: 'Registrar decisión',
    says: /Vas a registrar: Suspensión mantenida/,
    back: 'Revisar otra vez',
  });
  await team.context().close();
  await another.context().close();
});

test('the decision of the team about a profile', async ({ request, page, browser }) => {
  const email = await sitter(request, 'Vera');
  const [{ id }] = await query('select id from "user" where email = $1', [email]);
  await owner(page.request);
  const reported = await page.request.post(`${API}/sitters/${id}/reports`, {
    headers: { origin },
    data: { reason: 'impersonation', details: 'La casa de las fotos no es la suya.' },
  });
  expect(reported.ok(), await reported.text()).toBe(true);
  const team = await panel(browser);
  await team.goto(`/admin/profiles/${id}`);
  await team.getByRole('radio', { name: 'Ocultar la ficha hasta que la corrija' }).click();
  await team.getByRole('radio', { name: 'En la presentación' }).click();
  await team.getByLabel('Motivo de la decisión').fill('Las fotos son de su casa, lo comprobamos.');
  await ask(team, {
    opens: 'Registrar decisión',
    says: /Vas a registrar/,
    back: 'Revisar otra vez',
  });
  await team.context().close();
});

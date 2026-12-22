import { expect, test } from '@playwright/test';

import { audit, confirmationFor, openReport, query, sitter } from './helpers.js';
import { panel, subjects } from './reviews.js';
import { unique } from './unique.js';

const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];

test('a visitor reports the profile of a sitter, who reads what to change and is seen again', async ({
  page,
  browser,
}) => {
  const sitterEmail = await sitter(page.request, 'Vera', EVERY_DAY);
  const [{ id }] = await query('select id from "user" where email = $1', [sitterEmail]);
  const email = `e2e-visitor-${unique()}@example.com`;

  // Their own profile has nothing to report.
  await page.goto(`/sitters/${id}`);
  await expect(page.getByRole('heading', { name: /Vera/ }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Más opciones: Ficha de Vera' })).toHaveCount(0);

  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(`/sitters/${id}`);
  await openReport(visitor, 'Ficha de Vera', 'Denunciar esta ficha');
  // How they behaved is reported from the booking: it is explained, and there is nothing to send.
  await visitor.getByRole('radio', { name: 'Tuve un problema con esta persona' }).click();
  await expect(visitor.getByRole('button', { name: 'Ver mis reservas' })).toBeVisible();
  await expect(visitor.getByRole('button', { name: 'Enviar denuncia' })).toHaveCount(0);
  await expect.poll(() => audit(visitor)).toEqual([]);

  await visitor.getByRole('radio', { name: 'Dice algo falso sobre su experiencia' }).click();
  await visitor.getByLabel('Tu nombre').fill('Leo');
  await visitor.getByLabel('Correo electrónico').fill(email);
  await visitor.getByRole('button', { name: 'Enviar denuncia' }).click();
  await expect(visitor.getByRole('alert')).toBeVisible();
  await visitor.getByLabel(/^Cuéntanos/).fill('Dice que es veterinaria y no lo es');
  await visitor.getByRole('button', { name: 'Enviar denuncia' }).click();
  await expect(visitor.getByText('Gracias. La revisaremos')).toBeVisible();
  await expect.poll(() => subjects(page.request, email)).toEqual(['Hemos recibido tu denuncia']);

  const reason = 'La presentación dice que eres veterinaria y no lo has acreditado.';
  const team = await panel(browser);
  await team.getByRole('tab', { name: 'Fichas' }).click();
  await expect(team.getByRole('button', { name: /Vera S\./ }).first()).toBeVisible();
  await team.goto(`/admin/profiles/${id}`);
  await expect(team.getByText('Dice que es veterinaria y no lo es')).toBeVisible();
  // As it was reported and as it is now: the private copy of the photo loads too.
  const photos = team.getByRole('main').getByRole('img', { name: 'Vera' });
  await expect
    .poll(() => photos.evaluateAll((all) => all.filter((one) => one.clientWidth > 150).length))
    .toBeGreaterThanOrEqual(2);
  await team.getByRole('radio', { name: 'Retirar la foto y ocultar la ficha' }).click();
  await team.getByLabel('Motivo de la decisión').fill(reason);
  await team.getByRole('button', { name: 'Registrar decisión' }).click();
  await expect(team.getByText('Elige dónde está el problema')).toBeVisible();
  await team.getByRole('radio', { name: 'En la presentación' }).click();
  await expect.poll(() => audit(team)).toEqual([]);
  await team.getByRole('button', { name: 'Registrar decisión' }).click();
  await team.getByRole('button', { name: 'Sí, registrar' }).click();
  await expect(team.getByText('Ficha oculta · Foto retirada')).toBeVisible();
  await expect(team.getByText('Ahora no la ve nadie.')).toBeVisible();
  // Whoever took the measure is not the one who undoes it.
  await expect(team.getByText('Si hay que quitar la medida')).toBeVisible();
  await expect.poll(() => audit(team)).toEqual([]);
  expect((await visitor.reload()).status()).toBe(404);

  await page.goto('/account');
  await expect(page.getByRole('heading', { name: 'Tu ficha está oculta' })).toBeVisible();
  await expect(page.getByText(reason)).toBeVisible();
  await expect(page.getByText('Añade otra: la que retiramos')).toBeVisible();
  await expect.poll(() => audit(page)).toEqual([]);
  await page.getByRole('button', { name: 'Cambiar mi presentación' }).click();
  await page
    .getByLabel('Sobre ti')
    .fill('Paseo perros por el parque cada tarde, con calma y sin prisas.');
  await page.getByRole('button', { name: 'Guardar mi oferta' }).click();

  // Only the photo is left to change.
  await expect(page.getByRole('heading', { name: 'Hemos retirado tu foto' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Añadir otra foto' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cambiar mi presentación' })).toHaveCount(0);
  expect((await visitor.reload()).status()).toBe(200);
  await visitor.context().close();
  await team.reload();
  await expect(team.getByText('Ha cambiado: la presentación')).toBeVisible();
  await team.context().close();
});

/** Reports the profile from another browser, without an account. */
async function reportProfile(browser, id) {
  const visitor = await (await browser.newContext()).newPage();
  const email = `e2e-visitor-${unique()}@example.com`;
  await visitor.goto(`/sitters/${id}`);
  await openReport(visitor, 'Ficha de Vera', 'Denunciar esta ficha');
  await visitor.getByRole('radio', { name: 'Es ofensiva' }).click();
  await visitor.getByLabel('Tu nombre').fill('Leo');
  await visitor.getByLabel('Correo electrónico').fill(email);
  await visitor.getByRole('button', { name: 'Enviar denuncia' }).click();
  await expect(visitor.getByText('Gracias. La revisaremos')).toBeVisible();
  return { visitor, email };
}

async function record(team, reason) {
  await team.getByLabel('Motivo de la decisión').fill(reason);
  await team.getByRole('button', { name: 'Registrar decisión' }).click();
  await team.getByRole('button', { name: 'Sí, registrar' }).click();
}

test('somebody else of the team undoes a measure', async ({ page, browser }) => {
  const sitterEmail = await sitter(page.request, 'Vera', EVERY_DAY);
  const [{ id }] = await query('select id from "user" where email = $1', [sitterEmail]);
  const { visitor, email } = await reportProfile(browser, id);

  const one = await panel(browser);
  await one.goto(`/admin/profiles/${id}`);
  await one.getByRole('radio', { name: 'Ocultar la ficha hasta que la corrija' }).click();
  await one.getByRole('radio', { name: 'En la presentación' }).click();
  await record(one, 'La presentación insulta a otras personas que cuidan animales.');
  await expect(one.getByText('Ahora no la ve nadie.')).toBeVisible();
  expect((await visitor.reload()).status()).toBe(404);

  const another = await panel(browser);
  await another.goto(`/admin/profiles/${id}`);
  // The only thing left to decide, so it is chosen already.
  await expect(another.getByRole('radio')).toHaveCount(1);
  await expect(another.getByRole('radio', { name: 'Quitar la medida' })).toBeChecked();
  await expect.poll(() => audit(another)).toEqual([]);
  await record(another, 'Leída otra vez, la presentación no insulta a nadie.');
  await expect(another.getByText('La ve cualquiera.')).toBeVisible();
  await expect(another.getByText('Medida quitada')).toBeVisible();
  expect((await visitor.reload()).status()).toBe(200);
  await expect
    .poll(() => subjects(page.request, email))
    .toContain('Hemos quitado la medida sobre la ficha que denunciaste');
  await expect
    .poll(() => subjects(page.request, sitterEmail))
    .toContain('Hemos quitado la medida sobre tu ficha de cuidador');
  await page.goto('/profile');
  await expect(page.getByRole('button', { name: 'Cambiar foto' })).toBeVisible();
  await page.goto('/account');
  await expect(page.getByRole('link', { name: 'Editar perfil' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Tu ficha está oculta' })).toHaveCount(0);
  for (const other of [visitor, one, another]) await other.context().close();
});

test('a sitter suspended for their profile asks for a review, and the team lifts it', async ({
  page,
  browser,
  isMobile,
}) => {
  const sitterEmail = await sitter(page.request, 'Vera', EVERY_DAY);
  const [{ id }] = await query('select id from "user" where email = $1', [sitterEmail]);
  const { visitor, email } = await reportProfile(browser, id);
  const reason = 'Pide el dinero por fuera y después no aparece en la casa.';

  const one = await panel(browser);
  await one.goto(`/admin/profiles/${id}`);
  await one.getByRole('radio', { name: /^Suspender la cuenta/ }).click();
  await one.getByRole('radio', { name: '7 días' }).click();
  await record(one, reason);
  await expect(one.getByText(/^Cuenta suspendida hasta el /)).toBeVisible();
  await expect.poll(() => audit(one)).toEqual([]);
  expect((await visitor.reload()).status()).toBe(404);
  // Whoever reported it is told that something was done, not what.
  await expect
    .poll(() => subjects(page.request, email))
    .toContain('Hemos actuado sobre la ficha que denunciaste');

  await expect
    .poll(() => subjects(page.request, sitterEmail))
    .toContain('Tu cuenta de Cuidacola está suspendida');
  await page.goto(await confirmationFor(page.request, sitterEmail));
  await expect(page.getByText(reason)).toBeVisible();
  // On a desktop what happens next is said beside the form (spec 024, D13).
  if (!isMobile) {
    const next = page.getByRole('heading', { name: 'Qué pasa después' });
    const field = page.getByLabel('Cuéntanos tu versión');
    await expect(next).toBeVisible();
    const box = await field.boundingBox();
    expect((await next.boundingBox()).x).toBeGreaterThan(box.x + box.width);
  }
  await expect.poll(() => audit(page)).toEqual([]);
  await page.getByLabel('Cuéntanos tu versión').fill('Nunca he pedido dinero por fuera.');
  await page.getByRole('button', { name: 'Pedir la revisión' }).click();
  await expect(page.getByText('Otra persona del equipo lo está revisando.')).toBeVisible();

  const [{ id: asked }] = await query(
    'select appeal.id from appeal join suspension on suspension.id = suspension_id where user_id = $1',
    [id],
  );
  const another = await panel(browser);
  await another.goto(`/admin/appeals/${asked}`);
  await expect(another.getByText('Nunca he pedido dinero por fuera.')).toBeVisible();
  await another.getByRole('button', { name: 'Ver la denuncia' }).click();
  await expect(another).toHaveURL(new RegExp(`/admin/profiles/${id}$`));
  const lift = another.getByRole('button', { name: 'Levantar la suspensión' });
  await lift.click();
  await another.getByLabel('Por qué la levantas').fill('Ha quitado el teléfono de su ficha.');
  await lift.click();
  await expect(another.getByText('La ve cualquiera.')).toBeVisible();
  await expect(another.getByRole('button', { name: 'Levantar la suspensión' })).toHaveCount(0);
  // The review goes with it, and the sitter is told.
  await another.goto(`/admin/appeals/${asked}`);
  await expect(another.getByText('Alguien del equipo levantó la suspensión')).toBeVisible();
  await expect(another.getByRole('button', { name: 'Registrar decisión' })).toHaveCount(0);
  await expect
    .poll(() => subjects(page.request, sitterEmail))
    .toContain('Hemos levantado la suspensión de tu cuenta de Cuidacola');
  expect((await visitor.reload()).status()).toBe(200);
  for (const other of [visitor, one, another]) await other.context().close();
});

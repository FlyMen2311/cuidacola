import { expect, test } from '@playwright/test';

import { audit, openReport } from './helpers.js';
import { answered, decide, panel, subjects } from './reviews.js';
import { unique } from './unique.js';

test('someone without an account reports a review, and the team hides its comment', async ({
  page,
  browser,
  request,
  playwright,
}) => {
  const { sitterId, comment, answer, ownerEmail } = await answered(
    request,
    await playwright.request.newContext(),
  );
  const email = `e2e-visitor-${unique()}@example.com`;

  await page.goto(`/sitters/${sitterId}`);
  await page.getByRole('button', { name: 'Cómo funcionan las valoraciones' }).click();
  await expect(page.getByText('Cuándo ocultamos o retiramos una')).toBeVisible();

  await openReport(page, 'Valoración de Nora', 'Denunciar esta valoración');
  // Not agreeing with the stars is no report: it is explained, and there is nothing to send.
  await page.getByRole('radio', { name: 'No estoy de acuerdo con la nota' }).click();
  await expect(page.getByText('No retiramos una valoración por no estar de acuerdo')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Enviar denuncia' })).toHaveCount(0);
  await expect.poll(() => audit(page)).toEqual([]);

  await page.getByRole('radio', { name: 'Es ofensiva o amenazante' }).click();
  await page.getByLabel('Tu nombre').fill('Leo');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByRole('button', { name: 'Enviar denuncia' }).click();
  await expect(page.getByText('Gracias. La revisaremos')).toBeVisible();
  await expect.poll(() => subjects(request, email)).toEqual(['Hemos recibido tu denuncia']);
  // A report alone hides nothing.
  await expect(page.getByText(comment)).toBeVisible();

  const team = await panel(browser);
  // Until one is chosen, the right column says what to do, in the words of this tab.
  await expect(
    team.getByText('Elige una valoración o una respuesta de la lista para verla aquí.'),
  ).toBeVisible();
  await decide(team, comment, 'Ocultar el comentario', 'Insulta a quien cuidó del animal.');
  await expect(team.getByText('Si hay que volver a mostrarla completa')).toBeVisible();
  await expect.poll(() => audit(team)).toEqual([]);
  await team.context().close();

  // The words go, the stars and the answer stay.
  await page.reload();
  await expect(page.getByText('El equipo ha ocultado este comentario')).toBeVisible();
  await expect(page.getByText(comment)).toHaveCount(0);
  await expect(page.getByText(answer)).toBeVisible();
  await expect(page.getByLabel('Nota media 3,0 sobre 5').first()).toBeVisible();
  await expect
    .poll(() => subjects(request, email))
    .toContain('Hemos ocultado el comentario que denunciaste');
  await expect
    .poll(() => subjects(request, ownerEmail))
    .toContain('Hemos ocultado el comentario de tu valoración');
});

test('the person reviewed reports it, one of the team withdraws it and another shows it again', async ({
  page,
  browser,
  request,
}) => {
  const { id, sitterId, comment, ownerEmail, sitterEmail } = await answered(request, page.request);
  await page.goto(`/bookings/${id}`);
  await page.getByRole('button', { name: /^Valoraciones/ }).click();
  await openReport(page, 'Su valoración', 'Denunciar esta valoración');
  await page.getByRole('radio', { name: 'Es falsa o se escribió bajo presión' }).click();
  await page.getByLabel(/^Cuéntanos/).fill('Me pidió dinero para cambiarla');
  // With an account there is nothing else to fill in.
  await expect(page.getByLabel('Tu nombre')).toHaveCount(0);
  await expect.poll(() => audit(page)).toEqual([]);
  await page.getByRole('button', { name: 'Enviar denuncia' }).click();
  await expect(page.getByText('Gracias. La revisaremos')).toBeVisible();

  const first = await panel(browser);
  await first.getByRole('button', { name: comment }).click();
  await expect(first.getByText('La denuncia la persona valorada')).toBeVisible();
  await first.getByRole('radio', { name: 'Retirar la valoración' }).click();
  await expect(first.getByText(/Después: sin valoraciones/)).toBeVisible();
  await expect.poll(() => audit(first)).toEqual([]);
  await decide(
    first,
    comment,
    'Retirar la valoración',
    'Hay mensajes en los que pide dinero a cambio.',
    'Se escribió bajo presión',
  );
  // Whoever took the measure is not the one who undoes it.
  await expect(first.getByText('Si hay que volver a mostrarla completa')).toBeVisible();
  await expect(first.getByRole('radio')).toHaveCount(0);
  await first.context().close();

  await page.goto(`/sitters/${sitterId}`);
  await expect(page.getByRole('heading', { name: /Vera/ }).first()).toBeVisible();
  await expect(page.getByText(comment)).toHaveCount(0);
  await expect(page.getByLabel(/^Nota media/)).toHaveCount(0);
  await expect.poll(() => subjects(request, ownerEmail)).toContain('Hemos retirado tu valoración');
  await expect
    .poll(() => subjects(request, sitterEmail))
    .toContain('Hemos retirado la valoración que denunciaste');

  const second = await panel(browser);
  await decide(
    second,
    comment,
    'Volver a mostrar la valoración',
    'Los mensajes eran de otra reserva distinta.',
  );
  await expect(second.getByText('No hay nada que decidir')).toBeVisible();
  await second.context().close();

  await page.reload();
  await expect(page.getByText(comment)).toBeVisible();
});

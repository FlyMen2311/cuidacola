import { expect, test } from '@playwright/test';

import { audit, openReport } from './helpers.js';
import { probe } from './probe.js';
import { answered, decide, panel, subjects } from './reviews.js';
import { unique } from './unique.js';

probe();

test('someone without an account reports an answer, and the team hides it', async ({
  page,
  browser,
  request,
  playwright,
}) => {
  const { sitterId, answer } = await answered(request, await playwright.request.newContext());
  const email = `e2e-visitor-${unique()}@example.com`;

  await page.goto(`/sitters/${sitterId}`);
  await expect(page.getByText(answer)).toBeVisible();
  await openReport(page, 'Respuesta de Vera', 'Denunciar esta respuesta');
  await page.getByRole('radio', { name: 'Es ofensiva o amenazante' }).click();
  await page.getByRole('button', { name: 'Enviar denuncia' }).click();
  await expect(page.getByText('Escribe tu nombre')).toBeVisible();
  // Things fade in: asked again until they have, and what is really wrong stays wrong.
  await expect.poll(() => audit(page)).toEqual([]);
  await page.getByLabel('Tu nombre').fill('Leo');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByRole('button', { name: 'Enviar denuncia' }).click();
  await expect(page.getByText('Gracias. La revisaremos')).toBeVisible();
  await expect.poll(() => subjects(request, email)).toEqual(['Hemos recibido tu denuncia']);
  // A report alone hides nothing.
  await expect(page.getByText(answer)).toBeVisible();

  const team = await panel(browser);
  await decide(team, answer, 'Ocultar la respuesta', 'Insulta a quien dejó la valoración.');
  await expect(team.getByText('Si hay que volver a mostrarla')).toBeVisible();
  await expect.poll(() => audit(team)).toEqual([]);
  await team.context().close();

  await page.reload();
  await expect(page.getByText('Llegó tarde')).toBeVisible();
  await expect(page.getByText(answer)).toHaveCount(0);
  await expect
    .poll(() => subjects(request, email))
    .toContain('Hemos ocultado la respuesta que denunciaste');
});

test('an answer is reported from the booking after the session ended, and the team keeps it', async ({
  page,
  browser,
  playwright,
}) => {
  const { id, sitterId, answer } = await answered(
    page.request,
    await playwright.request.newContext(),
  );
  await page.goto(`/bookings/${id}`);

  // The booking itself is reported with its own reasons.
  await page.getByRole('button', { name: 'Ayuda con esta reserva' }).click();
  await page.getByRole('button', { name: 'Denunciar un problema' }).click();
  await page.getByRole('radio', { name: 'Trato abusivo' }).click();
  await page.getByRole('button', { name: 'Enviar denuncia' }).click();
  await expect(page.getByText('Gracias, hemos recibido tu denuncia.')).toBeVisible();

  await page.getByRole('button', { name: /^Valoraciones/ }).click();
  await openReport(page, 'Su respuesta', 'Denunciar esta respuesta');
  await page.getByRole('radio', { name: 'Otro motivo' }).click();
  await page.getByLabel('Cuéntanos qué pasa').fill('Cuenta cosas de mi casa');
  await expect(page.getByLabel('Tu nombre')).toHaveCount(0);
  await page.context().clearCookies();
  await page.getByRole('button', { name: 'Enviar denuncia' }).click();
  // What was written stays; only who it is from is missing.
  await page.getByLabel('Tu nombre').fill('Nora');
  await expect(page.getByLabel('Cuéntanos qué pasa')).toHaveValue('Cuenta cosas de mi casa');
  await page.getByLabel('Correo electrónico').fill(`e2e-visitor-${unique()}@example.com`);
  await page.getByRole('button', { name: 'Enviar denuncia' }).click();
  await expect(page.getByText('Gracias. La revisaremos')).toBeVisible();

  const team = await panel(browser);
  await decide(team, answer, 'Mantener la respuesta', 'Es dura, pero solo es una opinión.');
  await expect(team.getByText('No hay nada que decidir')).toBeVisible();
  await team.context().close();

  await page.goto(`/sitters/${sitterId}`);
  await expect(page.getByText(answer)).toBeVisible();
});

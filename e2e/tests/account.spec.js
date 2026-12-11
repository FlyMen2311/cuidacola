import { expect, test } from '@playwright/test';

const MAIL = 'http://localhost:8025/api/v1';

async function linkSentTo(request, email, subject) {
  let link;
  await expect
    .poll(async () => {
      const found = await request.get(`${MAIL}/search`, {
        params: { query: `to:${email} subject:"${subject}"` },
      });
      const [message] = (await found.json()).messages;
      if (!message) return undefined;
      const body = await (await request.get(`${MAIL}/message/${message.ID}`)).json();
      link = body.Text.match(/https?:\/\/\S+/)?.[0];
      return link;
    })
    .toBeTruthy();
  return link;
}

test('sign up, confirm the email, and sign in again', async ({ page, request }) => {
  const email = `e2e-${Date.now()}@example.com`;
  const password = `clave-de-prueba-${Date.now()}`;

  await page.goto('/');
  await page.getByRole('button', { name: /Busco quien cuide/ }).click();

  await page.getByLabel('Tu nombre').fill('Ana');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.getByText('Tienes que ser mayor de 18 años')).toBeVisible();

  await page.getByRole('checkbox', { name: /mayor de 18/ }).click();
  await page.getByRole('checkbox', { name: /términos/ }).click();
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.getByText('Revisa tu correo')).toBeVisible();

  await page.goto(await linkSentTo(request, email, 'Confirma tu correo'));
  await expect(page.getByText('Hola, Ana')).toBeVisible();

  // The session survives a reload.
  await page.reload();
  await expect(page.getByText('Hola, Ana')).toBeVisible();

  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await page.goto('/account');
  await expect(page.getByText('Hola de nuevo')).toBeVisible();

  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByText('Hola, Ana')).toBeVisible();
});

test('recover a forgotten password', async ({ page, request }) => {
  const email = `e2e-reset-${Date.now()}@example.com`;
  const password = `clave-nueva-${Date.now()}`;
  const created = await request.post('http://localhost:3000/v1/auth/sign-up/email', {
    headers: { origin: 'http://localhost:8080' },
    data: { email, password: `${password}-vieja`, name: 'Eva', isAdult: true, acceptTerms: true },
  });
  expect(created.ok()).toBe(true);
  await page.goto(await linkSentTo(request, email, 'Confirma tu correo'));

  await page.context().clearCookies();
  await page.goto('/forgot-password');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByRole('button', { name: 'Enviar enlace' }).click();
  await expect(page.getByText(/recibirás un enlace/)).toBeVisible();

  await page.goto(await linkSentTo(request, email, 'Cambia tu contraseña'));
  await page.getByLabel('Contraseña nueva', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Guardar' }).click();
  await page.getByRole('button', { name: 'Ir a entrar' }).click();

  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByText('Hola, Eva')).toBeVisible();
});

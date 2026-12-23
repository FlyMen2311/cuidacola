// Spec 040: the mail to whoever signs up with an address that already has an account leads on.
import { expect, test } from '@playwright/test';

import { API, MAIL, origin } from './helpers.js';
import { unique } from './unique.js';

test('the mail about an existing account opens signing in and a new password', async ({
  page,
  request,
}) => {
  const email = `e2e-twice-${unique()}@example.com`;
  for (let times = 0; times < 2; times++) {
    const asked = await request.post(`${API}/auth/sign-up/email`, {
      headers: { origin },
      data: {
        email,
        password: `clave-${unique()}`,
        name: 'Eva',
        isAdult: true,
        acceptTerms: true,
      },
    });
    expect(asked.ok()).toBe(true);
  }
  let mail;
  await expect
    .poll(async () => {
      const found = await request.get(`${MAIL}/search`, { params: { query: `to:${email}` } });
      mail = (await found.json()).messages.find((one) => /Ya tienes/.test(one.Subject));
      return Boolean(mail);
    })
    .toBe(true);
  const { Text } = await (await request.get(`${MAIL}/message/${mail.ID}`)).json();
  const [signIn, forgot] = Text.match(/https?:\/\/\S+/g);

  await page.goto(signIn);
  await expect(page.getByRole('heading', { name: 'Hola de nuevo' })).toBeVisible();
  await page.goto(forgot);
  await expect(page.getByRole('heading', { name: 'Recupera tu contraseña' })).toBeVisible();
});

import { expect, test } from '@playwright/test';

const API = 'http://localhost:3000/v1';
const MAIL = 'http://localhost:8025/api/v1';
const origin = 'http://localhost:8080';
const PICTURE = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAEklEQVQImWM40eZ1os2LAUIBAC6mBmFrE0fVAAAAAElFTkSuQmCC',
  'base64',
);

/** A sitter ready to be found, set up through the API. */
async function sitter(request, firstName) {
  const email = `e2e-found-${Date.now()}@example.com`;
  const created = await request.post(`${API}/auth/sign-up/email`, {
    headers: { origin },
    data: {
      email,
      password: `clave-de-vecina-${Date.now()}`,
      name: firstName,
      isAdult: true,
      acceptTerms: true,
    },
  });
  expect(created.ok()).toBe(true);

  let link;
  await expect
    .poll(async () => {
      const found = await request.get(`${MAIL}/search`, { params: { query: `to:${email}` } });
      const [message] = (await found.json()).messages;
      if (!message) return undefined;
      const body = await (await request.get(`${MAIL}/message/${message.ID}`)).json();
      link = body.Text.match(/https?:\/\/\S+/)?.[0];
      return link;
    })
    .toBeTruthy();
  // Confirming leaves this request context signed in.
  await request.get(link, { maxRedirects: 0 });

  const put = async (path, data, headers = {}) => {
    const response = await request.put(`${API}/me${path}`, {
      headers: { origin, ...headers },
      data,
    });
    expect(response.ok(), `${path}: ${response.status()}`).toBe(true);
  };
  await put('/profile', {
    firstName,
    lastName: 'Soler',
    postalCode: '46006',
    city: 'Valencia',
    phone: null,
  });
  await put('/sitter', { enabled: true });
  await put('/photo', PICTURE, { 'content-type': 'image/png' });
  await put('/sitter-offer', {
    description: 'Vivo junto al parque y saco a pasear a los perros cada tarde.',
    prices: { boarding: null, visits: null, walks: 950 },
    pets: ['dog'],
    dogSizes: ['medium'],
    maxPets: 2,
    weekdays: [6, 7],
  });
}

test('find a sitter nearby without an account', async ({ page, playwright }) => {
  const name = `Lola${Date.now().toString(36)}`;
  const theirs = await playwright.request.newContext();
  await sitter(theirs, name);
  await theirs.dispose();

  await page.goto('/');
  await page.getByRole('button', { name: 'Busco cuidador' }).click();
  await page.getByRole('button', { name: 'Buscar' }).click();
  await expect(page.getByText('Escribe un código postal español, de 5 cifras')).toBeVisible();

  await page.getByLabel('Tu código postal').fill('46006');
  await page.getByRole('radio', { name: 'Paseos' }).click();
  await page.getByRole('button', { name: 'Buscar' }).click();
  await page.getByRole('button', { name: `${name} S.` }).click();
  await expect(page.getByText('Vivo junto al parque')).toBeVisible();
  await expect(page.getByText('9,50 €', { exact: true })).toBeVisible();

  // The address of a profile works on its own.
  await page.reload();
  await expect(page.getByText('Sábado, Domingo')).toBeVisible();
});

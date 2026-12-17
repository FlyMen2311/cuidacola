import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';
import pg from 'pg';

import { unique } from './unique.js';

export const API = 'http://localhost:3000/v1';
export const MAIL = 'http://localhost:8025/api/v1';
export const origin = 'http://localhost:8080';
export const PICTURE = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAEklEQVQImWM40eZ1os2LAUIBAC6mBmFrE0fVAAAAAElFTkSuQmCC',
  'base64',
);

/** What an automated audit can find at level A and AA of WCAG 2.1 (spec 014, FR-009). */
export async function audit(page) {
  const { violations } = await new AxeBuilder({ page })
    // The map is a third-party canvas; its list of results is the accessible way in.
    .exclude('.maplibregl-map')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  return violations.map((one) => `${one.id}: ${one.help} (${one.nodes.length})`);
}

/** Asks the local database for what the API has no way to do, like moving a booking to the past. */
export async function query(text, values) {
  process.loadEnvFile('../.env');
  const client = new pg.Client({
    host: '127.0.0.1',
    user: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,
    database: process.env.POSTGRES_DB,
  });
  await client.connect();
  try {
    return (await client.query(text, values)).rows;
  } finally {
    await client.end();
  }
}

export async function confirmationFor(request, email) {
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
  return link;
}

/** A sitter ready to be found, set up through the API. Returns their email. */
export async function sitter(request, firstName, weekdays = [6, 7]) {
  const email = `e2e-found-${unique()}@example.com`;
  const created = await request.post(`${API}/auth/sign-up/email`, {
    headers: { origin },
    data: {
      email,
      password: `clave-de-vecina-${unique()}`,
      name: firstName,
      isAdult: true,
      acceptTerms: true,
    },
  });
  expect(created.ok()).toBe(true);

  const link = await confirmationFor(request, email);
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
    weekdays,
  });
  return email;
}

/** An owner with a profile and a dog, signed in on `request` and ready to book. */
export async function owner(request) {
  const email = `e2e-owner-${unique()}@example.com`;
  const created = await request.post(`${API}/auth/sign-up/email`, {
    headers: { origin },
    data: {
      email,
      password: `clave-de-duena-${unique()}`,
      name: 'Nora',
      isAdult: true,
      acceptTerms: true,
    },
  });
  expect(created.ok()).toBe(true);
  await request.get(await confirmationFor(request, email), { maxRedirects: 0 });
  const mine = { headers: { origin } };
  await request.put(`${API}/me/profile`, {
    ...mine,
    data: {
      firstName: 'Nora',
      lastName: 'Gil',
      postalCode: '46006',
      city: 'Valencia',
      phone: null,
    },
  });
  await request.post(`${API}/me/pets`, {
    ...mine,
    data: { name: 'Kira', species: 'dog', size: 'medium', birthYear: null, notes: null },
  });
  return email;
}

/** Opens the three dots of something published and its report, whose form takes the focus. */
export async function openReport(page, about, report) {
  await page.getByRole('button', { name: `Más opciones: ${about}` }).click();
  await page.getByRole('button', { name: report }).click();
  await expect(page.getByRole('button', { name: report })).toHaveCount(0);
  await expect
    .poll(() => page.evaluate(() => document.activeElement?.textContent ?? ''))
    .toContain('Enviar denuncia');
}

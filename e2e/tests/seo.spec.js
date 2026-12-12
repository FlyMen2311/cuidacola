import { expect, test } from '@playwright/test';

import { sitter } from './helpers.js';

// What a crawler gets: the first response, with no script run (spec 005, FR-010 to FR-012).
test.use({ javaScriptEnabled: false });

const SITE = 'http://localhost:8080';

test('a sitter page holds its content in the first response', async ({ page, playwright }) => {
  const name = `Seo${Date.now().toString(36)}`;
  const theirs = await playwright.request.newContext({ javaScriptEnabled: true });
  await sitter(theirs, name);
  const list = await (
    await theirs.get('http://localhost:3000/v1/sitters', {
      params: { postalCode: '46006', radiusKm: 50 },
    })
  ).json();
  const id = list.sitters.find((one) => one.firstName === name).id;
  await theirs.dispose();

  const response = await page.request.get(`${SITE}/sitters/${id}`);
  expect(response.status()).toBe(200);
  const html = await response.text();
  expect(html).toContain(`<title>${name} S., cuidador de mascotas en Valencia · Cuidacola</title>`);
  expect(html).toContain('<meta name="description" content="Vivo junto al parque');
  expect(html).toContain(`<link rel="canonical" href="${SITE}/sitters/${id}"`);
  expect(html).toContain('property="og:title"');
  expect(html).toContain('property="og:image"');
  // The words of the page, not only its tags.
  expect(html).toContain('Vivo junto al parque');
  // Structured data, with what the page already shows and nothing more (FR-002).
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
  expect(ld).toMatchObject({ '@type': 'Service', areaServed: { name: 'Valencia' } });
  expect(html).not.toMatch(/Soler|46006/);
  // One title only: the first is the one that counts.
  expect(html.match(/<title>/g)).toHaveLength(1);
  expect(html).not.toContain('noindex');
});

test('a sitter that does not exist answers 404', async ({ page }) => {
  const response = await page.request.get(`${SITE}/sitters/no-such-sitter`);
  expect(response.status()).toBe(404);
  expect(response.headers()['x-robots-tag']).toBe('noindex');
  expect(await response.text()).toContain('Este cuidador ya no está disponible');
});

test('public pages have a title of their own and the private ones stay out of the search engines', async ({
  page,
}) => {
  const html = async (path) => (await page.request.get(`${SITE}${path}`)).text();
  expect(await html('/search')).toContain('<title>Busca cuidador · Cuidacola</title>');
  expect(await html('/sign-in')).toContain('<title>Entrar · Cuidacola</title>');
  expect(await html('/')).toContain('Cuidadores de mascotas cerca de ti');
  for (const path of ['/account', '/admin', '/bookings', '/pets', '/profile', '/chat', '/book']) {
    expect(await html(path), path).toMatch(/<meta name="robots" content="noindex, nofollow"/);
  }
  expect(await html('/search')).not.toContain('noindex');
});

test('the sitemap lists the public sitters and robots.txt announces it', async ({
  page,
  playwright,
}) => {
  const name = `Map${Date.now().toString(36)}`;
  const theirs = await playwright.request.newContext({ javaScriptEnabled: true });
  await sitter(theirs, name);
  const list = await (
    await theirs.get('http://localhost:3000/v1/sitters', {
      params: { postalCode: '46006', radiusKm: 50 },
    })
  ).json();
  const id = list.sitters.find((one) => one.firstName === name).id;
  await theirs.dispose();

  const sitemap = await page.request.get(`${SITE}/sitemap.xml`);
  expect(sitemap.status()).toBe(200);
  expect(sitemap.headers()['content-type']).toContain('application/xml');
  const xml = await sitemap.text();
  expect(xml).toContain(`<loc>${SITE}/sitters/${id}</loc>`);
  expect(xml).toContain(`<loc>${SITE}/search</loc>`);
  // Nothing private: addresses and dates only.
  expect(xml).not.toMatch(/Soler|46006|@/);

  const robots = await (await page.request.get(`${SITE}/robots.txt`)).text();
  expect(robots).toContain(`Sitemap: ${SITE}/sitemap.xml`);
  expect(robots).toContain('Disallow: /account');
  // A rule is a prefix: the one for the screen of one's own offer must not close the public pages.
  expect(robots).toContain('Disallow: /sitter$');
  expect(robots).not.toMatch(/Disallow: \/sitters/);
});

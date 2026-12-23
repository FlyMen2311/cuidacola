import { expect, test } from '@playwright/test';

import { API } from './helpers.js';
import { answered } from './reviews.js';

/** Every heading that a screen reader knows on the page, as «level text». */
const headings = (page) =>
  page
    .getByRole('heading')
    .evaluateAll((all) =>
      all
        .filter((one) => one.checkVisibility())
        .map((one) => `${one.getAttribute('aria-level') ?? one.tagName[1]} ${one.textContent}`),
    );

/** One main heading, the one of the page, and the sections below it (spec 035). */
async function expectHeadings(page, path, sections = []) {
  await page.goto(path);
  await expect(async () => {
    const all = await headings(page);
    expect(
      all.filter((one) => one.startsWith('1 ')),
      `${path}: ${all}`,
    ).toHaveLength(1);
    for (const section of sections) expect(all, path).toContain(`2 ${section}`);
  }).toPass({ timeout: 10_000 });
}

test('a page has one main heading and its sections below it', async ({ page, isMobile }) => {
  // A phone does not show how it works on the welcome.
  await expectHeadings(page, '/', isMobile ? [] : ['Cómo funciona']);
  for (const path of ['/search', '/sign-in', '/sign-up', '/does-not-exist'])
    await expectHeadings(page, path);
});

test('the sections of the pages of an account are headings', async ({
  page,
  playwright,
  browser,
}) => {
  const theirs = await playwright.request.newContext();
  const { id, sitterId } = await answered(page.request, theirs);
  const { pets } = await (await page.request.get(`${API}/me/pets`)).json();

  await expectHeadings(page, '/profile', ['Quién eres', 'Dónde estás', 'Contacto']);
  await expectHeadings(page, `/pet?id=${pets[0].id}`, [
    'Quién es',
    'Lo que tiene que saber el cuidador',
  ]);
  await expectHeadings(page, `/sitters/${sitterId}`, ['Valoraciones']);
  for (const path of ['/pets', '/data', '/blocked', '/account', '/bookings', `/bookings/${id}`])
    await expectHeadings(page, path);
  for (const path of [`/chat?booking=${id}`, `/book?sitter=${sitterId}`])
    await expectHeadings(page, path);

  const sitter = await browser.newContext({ storageState: await theirs.storageState() });
  const offer = await sitter.newPage();
  await expectHeadings(offer, '/sitter', ['Servicios y precios', 'Cuándo puedes']);
  await expectHeadings(offer, '/gallery');
  await sitter.close();
});

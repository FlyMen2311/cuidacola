import { expect, test } from '@playwright/test';

import { answered } from './reviews.js';

// 320 px is a very small phone, and also what is left of a desktop with the page at 400 % (WCAG 1.4.10).
// Without motion, so that nothing is measured on its way in.
test.use({ viewport: { width: 320, height: 800 }, contextOptions: { reducedMotion: 'reduce' } });
test.skip(({ isMobile }) => !isMobile, 'narrow screens are phones');

/** What sticks out of the screen, except what is in a row that scrolls sideways on purpose. */
const outside = (page) =>
  page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const scrolls = (element) => {
      for (let up = element.parentElement; up; up = up.parentElement) {
        const sideways = /auto|scroll/.test(getComputedStyle(up).overflowX);
        if (sideways && up.scrollWidth > up.clientWidth + 1) return true;
      }
      return false;
    };
    const texts = [...document.querySelectorAll('body *')].filter(
      (one) =>
        !one.children.length && one.textContent.trim() && !one.closest('[aria-hidden="true"]'),
    );
    const out = texts.filter((one) => {
      const box = one.getBoundingClientRect();
      return box.width > 2 && (box.right > width + 1 || box.left < -1) && !scrolls(one);
    });
    const page = document.documentElement.scrollWidth > width ? ['the page scrolls sideways'] : [];
    return [...page, ...out.map((one) => one.textContent)];
  });

test('no screen sticks out, and nothing is written over something else', async ({
  page,
  playwright,
  browser,
}) => {
  test.setTimeout(90_000);
  const theirs = await playwright.request.newContext();
  const { id, sitterId } = await answered(page.request, theirs);
  const found = {};
  const look = async (screen, path) => {
    await screen.goto(path);
    await expect(screen.getByRole('heading').first()).toBeVisible();
    await expect(screen.getByRole('progressbar')).toHaveCount(0);
    const out = await outside(screen);
    if (out.length > 0) found[path] = out;
  };
  for (const path of [
    '/',
    '/search?postalCode=46006&service=walks',
    `/sitters/${sitterId}`,
    '/bookings',
    `/chat?booking=${id}`,
    '/account',
    '/profile',
    '/pets',
    '/pet',
    '/data',
    '/blocked',
  ]) {
    await look(page, path);
  }

  await look(page, `/bookings/${id}`);
  const box = async (text) => {
    const one = page.getByText(text, { exact: true }).filter({ visible: true }).last();
    await expect(one).toBeVisible();
    const { y, height } = await one.boundingBox();
    return { top: y, bottom: y + height };
  };
  // Where the money is arrives after the booking, and makes its line again: measured once it is there.
  await box('Entregado al cuidador');
  const price = await box('9,50 €');
  expect((await box('Total')).bottom).toBeLessThanOrEqual(price.top + 0.5);
  expect(price.bottom).toBeLessThanOrEqual((await box('Entregado al cuidador')).top + 0.5);

  await look(page, `/book?sitter=${sitterId}`);
  // The month takes two lines here: in the middle of its arrows, as with one.
  await expect(page.getByText(/^[A-Z][a-z]+ de 20\d\d$/)).toHaveCSS('text-align', 'center');
  const send = page.getByText('Enviar solicitud', { exact: true }).filter({ visible: true });
  await expect(send).toHaveCSS('text-align', 'center');

  const context = await browser.newContext({
    storageState: await theirs.storageState(),
    viewport: { width: 320, height: 800 },
    reducedMotion: 'reduce',
  });
  const sitting = await context.newPage();
  for (const path of ['/sitter', '/gallery', '/account']) await look(sitting, path);
  await expect(sitting.getByText('Desde 9,50 €', { exact: true })).toBeVisible();
  const label = await sitting.getByText('Editar mi oferta', { exact: true }).boundingBox();
  expect(label.height).toBeLessThanOrEqual(24);
  const value = await sitting.getByText('Desde 9,50 €', { exact: true }).boundingBox();
  expect(value.y).toBeGreaterThanOrEqual(label.y + label.height - 0.5);
  await context.close();
  await theirs.dispose();
  expect(found).toEqual({});
});

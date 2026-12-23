import { expect, test } from '@playwright/test';

import { API, audit, origin, PICTURE, query, sitter } from './helpers.js';

test('the photo sits left of the name and over the green band', async ({ page, playwright }) => {
  const theirs = await playwright.request.newContext();
  const email = await sitter(theirs, 'Vera');
  await theirs.dispose();
  const [{ id }] = await query('select id from "user" where email = $1', [email]);
  await page.goto(`/sitters/${id}`);

  const photo = page.getByRole('img', { name: 'Vera' });
  const name = page.getByRole('heading', { name: 'Vera S.', exact: true });
  await expect(photo).toBeVisible();
  await expect(name).toBeVisible();
  const avatar = await photo.boundingBox();
  const heading = await name.boundingBox();
  const desktop = page.viewportSize().width >= 1024;
  // 96 px on a phone and 128 px on a desktop, to the left of the name.
  expect([Math.round(avatar.width), Math.round(avatar.height)]).toEqual(
    desktop ? [128, 128] : [96, 96],
  );
  expect(avatar.x + avatar.width).toBeLessThanOrEqual(heading.x);
  // A white ring sets the face apart from the band or the photo of the home, as in the mockup.
  const ring = await photo.evaluate((element) => {
    let node = element;
    for (let step = 0; node && step < 6; step += 1, node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.borderTopWidth === '4px') return style.borderTopColor;
    }
    return null;
  });
  expect(ring).toBe('rgb(255, 255, 255)');

  // The sheet below starts straight under the band, with no rounded corners over it.
  const band = await page.evaluate(() => {
    const rect = (el) => el.getBoundingClientRect();
    const pick = (color) =>
      [...document.querySelectorAll('[role="main"] *')].find((el) => {
        const box = rect(el);
        return (
          getComputedStyle(el).backgroundColor === color && box.width > 200 && box.height >= 80
        );
      });
    const header = pick('rgb(31, 111, 84)');
    const sheet = pick('rgb(251, 247, 242)');
    if (!header || !sheet) return null;
    return { bottom: rect(header).bottom, sheetTop: rect(sheet).top };
  });
  expect(band).not.toBeNull();
  // The photo crosses the lower edge of the band.
  expect(avatar.y).toBeLessThan(band.bottom);
  expect(avatar.y + avatar.height).toBeGreaterThan(band.bottom);
  expect(Math.abs(band.sheetTop - band.bottom)).toBeLessThan(2);
  await expect.poll(() => audit(page)).toEqual([]);
});

test('the face of the sitter does not cover the photos of the home', async ({
  page,
  playwright,
  isMobile,
}) => {
  test.skip(isMobile, 'on a phone there is one photo, and the face sits on its corner on purpose');
  const theirs = await playwright.request.newContext();
  const email = await sitter(theirs, 'Vera');
  for (let n = 0; n < 3; n += 1) {
    const added = await theirs.post(`${API}/me/gallery`, {
      headers: { origin, 'content-type': 'image/png' },
      data: PICTURE,
    });
    expect(added.ok()).toBe(true);
  }
  await theirs.dispose();
  const [{ id }] = await query('select id from "user" where email = $1', [email]);
  await page.goto(`/sitters/${id}`);
  const face = page.getByRole('img', { name: 'Vera', exact: true });
  await expect(face).toBeVisible();
  const last = page.getByRole('button', { name: /^Foto 3 de 3/ });
  await expect(last).toBeVisible();
  const photo = await last.boundingBox();
  expect((await face.boundingBox()).y).toBeGreaterThanOrEqual(photo.y + photo.height);
});

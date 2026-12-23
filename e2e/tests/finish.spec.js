// Spec 025, T007: the order of the search card, the home's guarantees and the account's address.
import { expect, test } from '@playwright/test';

import { audit, owner, sitter } from './helpers.js';
import { unique } from './unique.js';

const GUARANTEES = [
  'Pago retenido hasta que termine el cuidado',
  'Reseñas solo de cuidados reales',
  'Si cancela el cuidador, recuperas todo',
];

test('each guarantee of the home has its own icon', async ({ page }) => {
  await page.goto('/');
  const icons = [];
  for (const text of GUARANTEES) {
    const line = page.getByTestId('guarantee').filter({ hasText: text });
    await expect(line).toHaveCount(1);
    const icon = line.locator('svg');
    await expect(icon).toHaveCount(1);
    icons.push(await icon.innerHTML());
  }
  expect(new Set(icons).size).toBe(GUARANTEES.length);

  // The steps of «Cómo funciona» have a sign of their own too, none of the guarantees', and no numbers.
  const steps = page.getByTestId('step');
  await expect(steps).toHaveCount(3);
  const marks = [];
  for (const step of await steps.all()) {
    await expect(step.locator('svg')).toHaveCount(1);
    await expect(step).not.toContainText(/^\s*\d/);
    marks.push(await step.locator('svg').innerHTML());
  }
  expect(new Set([...icons, ...marks]).size).toBe(6);
});

test('in the search the name weighs more than the price, which goes to the foot', async ({
  page,
  playwright,
}) => {
  const name = `Peso${unique()}`;
  const theirs = await playwright.request.newContext();
  await sitter(theirs, name);
  await theirs.dispose();
  await page.route('https://tiles.openfreemap.org/**', (route) => route.fulfill({ status: 404 }));
  await page.goto('/');
  await page.getByLabel('Tu código postal').fill('46006');
  await page.getByRole('radio', { name: 'Paseos' }).click();
  await page.getByRole('button', { name: 'Buscar cuidador' }).click();
  const card = page.getByRole('button', { name: `${name} S.` });
  await expect(card).toBeVisible();

  const sizes = await card.evaluate((element, shown) => {
    const find = (text) =>
      [...element.querySelectorAll('*')].find(
        (node) => node.childElementCount === 0 && node.textContent.trim() === text,
      );
    const title = find(shown);
    const price = [...element.querySelectorAll('*')].find(
      (node) => node.childElementCount === 0 && /^\d+(,\d\d)?\s€$/.test(node.textContent.trim()),
    );
    if (!title || !price) return null;
    const box = (node) => node.getBoundingClientRect();
    return {
      title: Number.parseFloat(getComputedStyle(title).fontSize),
      price: Number.parseFloat(getComputedStyle(price).fontSize),
      titleBottom: box(title).bottom,
      priceTop: box(price).top,
    };
  }, `${name} S.`);
  expect(sizes).not.toBeNull();
  expect(sizes.title).toBeGreaterThan(sizes.price);
  // The price goes under the name and the rest, at the foot of the card.
  expect(sizes.priceTop).toBeGreaterThan(sizes.titleBottom);
  // A new sitter says so in words next to the distance, not in a tag.
  await expect(card.getByText('Nuevo', { exact: true })).toBeVisible();
  await expect.poll(() => audit(page)).toEqual([]);
});

test('the address in the account takes one line, and is whole for a screen reader', async ({
  page,
  isMobile,
}) => {
  const email = await owner(page.request);
  await page.goto(isMobile ? '/account' : '/profile');
  const address = page.getByText(email, { exact: true });
  await expect(address).toBeVisible();
  const lines = await address.evaluate((element) => {
    const style = getComputedStyle(element);
    const line = Number.parseFloat(style.lineHeight) || Number.parseFloat(style.fontSize) * 1.4;
    return Math.round(element.getBoundingClientRect().height / line);
  });
  expect(lines).toBe(1);
  await expect.poll(() => audit(page)).toEqual([]);
});

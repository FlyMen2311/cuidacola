import { expect, test } from '@playwright/test';

import { audit, owner } from './helpers.js';

// Spec 023, story 1: on a desktop the account works like the bookings, the menu on the left and the
// part chosen on the right. Phones keep one screen at a time, which `account.spec.js` covers.

let pageErrors;
test.beforeEach(({ page }) => {
  pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
});
test.afterEach(() => {
  expect(pageErrors).toEqual([]);
});

const line = (page, name) => page.getByRole('link', { name, exact: true });
const heading = (page, name) => page.getByRole('heading', { name, exact: true });

test('the account keeps its menu beside each part, and each part keeps its address', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'the menu beside each part is for desktops');
  await owner(page.request);

  // Opening the account opens its first part, as the bookings open the first booking.
  await page.goto('/account');
  await expect(heading(page, 'Editar perfil')).toBeVisible();
  await expect(page.getByLabel('Nombre', { exact: true })).toHaveValue('Nora');
  await expect(line(page, 'Editar perfil')).toHaveAttribute('aria-current', 'page');
  // The menu is in view, so there is nothing to go back to.
  await expect(page.getByRole('button', { name: 'Volver' })).toHaveCount(0);
  await expect.poll(() => audit(page)).toEqual([]);

  // Going from one part to another needs no step back.
  await line(page, 'Mis mascotas').click();
  await expect(page).toHaveURL(/\/pets$/);
  await expect(heading(page, 'Tus mascotas')).toBeVisible();
  await expect(page.getByText('Kira')).toBeVisible();
  await expect(line(page, 'Mis mascotas')).toHaveAttribute('aria-current', 'page');
  await expect(line(page, 'Editar perfil')).not.toHaveAttribute('aria-current', 'page');

  await line(page, 'Mis datos').click();
  await expect(page).toHaveURL(/\/data$/);
  await expect(heading(page, 'Mis datos')).toBeVisible();
  await expect(line(page, 'Mis datos')).toHaveAttribute('aria-current', 'page');
  await expect.poll(() => audit(page)).toEqual([]);

  // The browser's back button goes back to the part before.
  await page.goBack();
  await expect(page).toHaveURL(/\/pets$/);
  await expect(heading(page, 'Tus mascotas')).toBeVisible();
  await expect(line(page, 'Mis mascotas')).toHaveAttribute('aria-current', 'page');

  // An address opened directly shows its part inside the same frame.
  await page.goto('/blocked');
  await expect(heading(page, 'Personas bloqueadas')).toBeVisible();
  await expect(line(page, 'Personas bloqueadas')).toHaveAttribute('aria-current', 'page');
  await expect(line(page, 'Editar perfil')).toBeVisible();
});

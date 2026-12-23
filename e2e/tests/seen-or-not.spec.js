// Spec 041: a sitter knows whether they come out in the search and, if not, what is missing.
import { expect, test } from '@playwright/test';

import { API, audit, origin, query, sitter } from './helpers.js';
import { unique } from './unique.js';

/** What the account says, from a fresh load. */
async function says(page, ...lines) {
  await page.goto('/account');
  const status = page.getByRole('status').filter({ visible: true, hasText: 'en las búsquedas' });
  for (const line of lines) await expect(status.getByText(line, { exact: true })).toBeVisible();
}

const NOT_YET = 'Aún no apareces en las búsquedas';

/** Whether the search near them shows this name, which is of nobody else, on any of its pages. */
async function found(request, name, postalCode) {
  for (let number = 1; ; number++) {
    const answer = await request.get(`${API}/sitters`, {
      params: { postalCode, service: 'walks', page: number },
    });
    expect(answer.ok()).toBe(true);
    const { sitters, hasMore } = await answer.json();
    if (JSON.stringify(sitters).includes(name)) return true;
    if (!hasMore) return false;
  }
}

test('the line says what the search does, whatever is missing', async ({ page }) => {
  const name = `Vera${unique()}`;
  const email = await sitter(page.request, name);
  const [{ id }] = await query('select id from "user" where email = $1', [email]);
  // Anywhere but where all the journeys put their sitters: there are thousands on a computer that has run them for long.
  const [{ code }] = await query('select code from postal_area order by random() limit 1');
  await query('update profile set postal_code = $1 where user_id = $2', [code, id]);
  await says(page, 'Apareces en las búsquedas');
  expect(await found(page.request, name, code)).toBe(true);
  await expect.poll(() => audit(page)).toEqual([]);

  const removed = await page.request.delete(`${API}/me/photo`, { headers: { origin } });
  expect(removed.ok()).toBe(true);
  await says(page, NOT_YET, 'Solo te falta tu foto.');
  expect(await found(page.request, name, code)).toBe(false);

  await query('delete from sitter_offer where user_id = $1', [id]);
  await says(page, NOT_YET, 'Te faltan tu foto y tu oferta.');
  await expect.poll(() => audit(page)).toEqual([]);
});

test('saving the offer without a photo says that it is the last thing', async ({ page }) => {
  await sitter(page.request, `Vera${unique()}`);
  await page.request.delete(`${API}/me/photo`, { headers: { origin } });
  await page.goto('/sitter');
  await page.getByRole('button', { name: 'Guardar mi oferta' }).click();
  await expect(page).not.toHaveURL(/\/sitter$/);
  const line = page.getByText('Solo te falta tu foto.').filter({ visible: true });
  await expect(line).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Añadir mi foto' }).filter({ visible: true }),
  ).toBeVisible();
});

for (const photo of [true, false]) {
  test(`what is under the line does not move when it arrives, ${photo ? 'with' : 'without'} a photo`, async ({
    page,
  }) => {
    await sitter(page.request, 'Vera');
    if (!photo) await page.request.delete(`${API}/me/photo`, { headers: { origin } });
    let letGo;
    const held = new Promise((resolve) => {
      letGo = resolve;
    });
    await page.route(/\/v1\/me\/(sitter-offer|gallery)$/, async (route) => {
      await held;
      await route.continue();
    });
    await page.goto('/account');
    const out = page.getByRole('button', { name: 'Cerrar sesión' }).filter({ visible: true });
    await expect(out).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    // Its entrance is over once it stays where it is.
    const top = async () => Math.round((await out.boundingBox()).y);
    await expect
      .poll(async () => {
        const before = await top();
        await page.waitForTimeout(150);
        return (await top()) - before;
      })
      .toBe(0);
    const before = await top();
    letGo();
    await expect(page.getByText(photo ? 'Apareces en las búsquedas' : NOT_YET)).toBeVisible();
    await expect(page.getByText(/^\d de \d$/).filter({ visible: true })).toBeVisible();
    expect(Math.abs((await top()) - before)).toBeLessThanOrEqual(4);
  });
}

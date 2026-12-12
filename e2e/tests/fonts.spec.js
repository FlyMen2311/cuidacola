import { expect, test } from '@playwright/test';

// A font that does not load does not break anything: the page just falls back to a system font and
// looks cheap. It happened once (the files sit under a folder that starts with a dot and the server
// ignored them), so this fails loudly instead.
test('the brand fonts and every file of the page load', async ({ page }) => {
  const missing = [];
  page.on('response', (response) => {
    if (response.status() >= 400) missing.push(`${response.status()} ${response.url()}`);
  });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  // The app registers its fonts a moment after the page is up, so wait for them rather than count once.
  await page.waitForFunction(() => document.fonts.size >= 3);
  const fonts = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].map((font) => `${font.family}:${font.status}`);
  });
  expect(fonts.filter((font) => !font.endsWith(':loaded'))).toEqual([]);
  expect(missing).toEqual([]);
  // And the text really is drawn with it, not with the fallback.
  const family = await page
    .getByText('Tu mascota')
    .first()
    .evaluate((el) => getComputedStyle(el).fontFamily);
  expect(family).toContain('PlusJakartaSans');
});

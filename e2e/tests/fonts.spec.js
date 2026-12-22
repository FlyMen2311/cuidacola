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

// Until the JavaScript ran, the headline used to be painted in the serif of the browser. The HTML
// itself has to declare the fonts, and name a sans to wait with.
test('the first paint already uses the brand font, before any JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  const asked = page.waitForResponse((response) => response.url().endsWith('.ttf'));
  await page.goto('/');
  // A hash of the content is in the name: nobody has to ask for it again on the next visit.
  expect((await asked).headers()['cache-control']).toContain('immutable');
  await expect
    .poll(() => page.evaluate(() => [...document.fonts].map((font) => font.status)))
    .toEqual(['loaded', 'loaded', 'loaded']);
  const family = await page
    .getByText('Tu mascota')
    .first()
    .evaluate((element) => getComputedStyle(element).fontFamily);
  expect(family).toMatch(/PlusJakartaSans.*sans-serif/);
  await context.close();
});

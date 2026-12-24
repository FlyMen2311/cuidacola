// How much code a page brings: on a slow phone, nothing answers to a tap until it is all there.
import { expect, test } from '@playwright/test';

test('signing in does not bring more code than it needs', async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  const scripts = new Set();
  let bytes = 0;
  cdp.on('Network.responseReceived', ({ requestId, type }) => {
    if (type === 'Script') scripts.add(requestId);
  });
  cdp.on('Network.loadingFinished', ({ requestId, encodedDataLength }) => {
    if (scripts.has(requestId)) bytes += encodedDataLength;
  });
  await page.goto('/sign-in', { waitUntil: 'networkidle' });
  expect(scripts.size).toBeGreaterThan(0);
  // Compressed. When it grows on purpose, raise it; when it does not, look for what came along.
  expect(Math.round(bytes / 1000)).toBeLessThan(610);
});

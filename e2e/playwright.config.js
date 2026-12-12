import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  forbidOnly: Boolean(process.env.CI),
  // No retries: a flaky test is a bug to fix, not to hide (constitution XI).
  retries: 0,
  // Every journey signs up through the same API, which hashes passwords: with one worker per core
  // (now doubled by the desktop project) the answers arrive later than the tests wait for them.
  workers: 4,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:8080',
    locale: 'es-ES',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'mobile-web', use: { ...devices['Pixel 7'] } },
    // The same journeys on a desktop browser: the screens are laid out differently (spec 014).
    {
      name: 'desktop-web',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
  ],
});

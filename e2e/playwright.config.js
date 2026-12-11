import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  forbidOnly: Boolean(process.env.CI),
  // No retries: a flaky test is a bug to fix, not to hide (constitution XI).
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:8080',
    locale: 'es-ES',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'mobile-web', use: { ...devices['Pixel 7'] } }],
});

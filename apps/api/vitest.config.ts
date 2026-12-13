import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.spec.ts', 'test/**/*.spec.ts'],
    // Starting the database container takes longer than the default.
    hookTimeout: 120_000,
    // The integration tests sign several people up against a real database: five seconds is too tight when
    // the machine is busy (a build running beside it), and a timeout there says nothing about the code.
    testTimeout: 30_000,
    // Required settings; only the photo tests talk to a real store.
    // The general limit would count every request of a test file as one address; the tests of the
    // limit itself turn it on.
    env: {
      S3_ACCESS_KEY: 'unused',
      S3_SECRET_KEY: 'unused',
      API_RATE_LIMIT: 'false',
      ERASURE_LEDGER: 'false',
    },
  },
  // esbuild-style transforms drop decorator metadata, which Nest DI needs.
  plugins: [swc.vite({ module: { type: 'es6' } })],
});

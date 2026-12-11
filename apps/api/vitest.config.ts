import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.spec.ts', 'test/**/*.spec.ts'],
    // Starting the database container takes longer than the default.
    hookTimeout: 120_000,
  },
  // esbuild-style transforms drop decorator metadata, which Nest DI needs.
  plugins: [swc.vite({ module: { type: 'es6' } })],
});

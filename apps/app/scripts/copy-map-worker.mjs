// MapLibre runs its heavy work in a web worker, and Metro cannot bundle one: the file is served as
// it is. It is copied from the package, so it is always the version the code was written for.
import { copyFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const dist = dirname(require.resolve('maplibre-gl/package.json'));
mkdirSync('public', { recursive: true });
copyFileSync(join(dist, 'dist/maplibre-gl-worker.mjs'), 'public/maplibre-gl-worker.mjs');

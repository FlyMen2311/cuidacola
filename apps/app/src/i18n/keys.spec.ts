import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { expect, it } from 'vitest';

import texts from './es.json';

const root = join(import.meta.dirname, '..');

const find = (key: string) =>
  key
    .split('.')
    .reduce<unknown>(
      (group, part) =>
        typeof group === 'object' && group !== null
          ? (group as Record<string, unknown>)[part]
          : undefined,
      texts,
    );

// A key that is missing, or that is a group of texts, is shown on the screen as it is written in the code.
it('has a text for every key that the screens ask for', () => {
  const missing = readdirSync(root, { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.tsx?$/.test(file) && !file.includes('.spec.'))
    .flatMap((file) =>
      [...readFileSync(join(root, file), 'utf8').matchAll(/\bt\(\s*'([\w.]+)'/g)]
        .map(([, key]) => key as string)
        .filter((key) => ![key, `${key}_other`].some((one) => typeof find(one) === 'string'))
        .map((key) => `${file}: ${key}`),
    );
  expect(missing).toEqual([]);
});

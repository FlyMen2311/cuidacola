import { expect, it } from 'vitest';

import { inOrder } from './use-latest';

it('leaves out an old answer once a newer one was shown', () => {
  const begin = inOrder();
  const old = begin();
  const newer = begin();
  expect(newer()).toBe(true);
  expect(old()).toBe(false);
});

it('shows each answer as it comes when they come in order, also with another on its way', () => {
  const begin = inOrder();
  const first = begin();
  const second = begin();
  expect(first()).toBe(true);
  expect(second()).toBe(true);
});

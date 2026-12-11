import { describe, expect, it, vi } from 'vitest';

// Only the merging is under test; the rest of the module needs a device.
vi.mock('expo-router', () => ({}));
vi.mock('react-native', () => ({}));
vi.mock('../profile/api', () => ({}));
vi.mock('@cuidacola/api-client', () => ({}));

import { merge } from './chat';

const message = (id: string, second: number) => ({
  id,
  mine: false,
  body: id,
  sentAt: `2027-03-01T10:00:0${second}.000Z`,
});

describe('merge', () => {
  it('keeps one of each, in the order they were sent', () => {
    const had = [message('a', 1), message('c', 3)];
    const merged = merge(had, [message('b', 2), message('c', 3)]);
    expect(merged.map((one) => one.id)).toEqual(['a', 'b', 'c']);
  });

  it('is the same list when nothing is new', () => {
    const had = [message('a', 1)];
    expect(merge(had, [message('a', 1)])).toBe(had);
  });
});

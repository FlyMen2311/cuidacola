import { describe, expect, it } from 'vitest';
import { isRecentSignIn } from './account.js';

describe('deleting needs a recent sign-in', () => {
  const now = new Date('2026-12-11T12:00:00Z');
  const ago = (minutes: number) => new Date(now.getTime() - minutes * 60_000);

  it('accepts a session opened moments ago', () => {
    expect(isRecentSignIn(ago(1), now)).toBe(true);
  });

  it('rejects one that has been open for a while', () => {
    expect(isRecentSignIn(ago(6), now)).toBe(false);
  });
});

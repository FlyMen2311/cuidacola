import { describe, expect, it } from 'vitest';
import { nextPath } from './next';

describe('nextPath', () => {
  it('keeps paths inside the app', () => {
    expect(nextPath('/sitters/abc', '/account')).toBe('/sitters/abc');
    expect(nextPath('/book?sitter=abc', '/account')).toBe('/book?sitter=abc');
    // A stay already filled in, as the booking screen writes it.
    const stay = '/book?sitter=abc&from=2026-12-28&pets=a%2Cb';
    expect(nextPath(stay, '/account')).toBe(stay);
  });
  it.each([undefined, '', '//evil.com', 'https://evil.com', '/\\evil.com', 'javascript:1'])(
    'falls back for %s',
    (bad) => {
      expect(nextPath(bad, '/account')).toBe('/account');
    },
  );
});

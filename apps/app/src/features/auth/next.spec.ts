import { describe, expect, it } from 'vitest';
import { nextPath } from './next';

describe('nextPath', () => {
  it('keeps paths inside the app', () => {
    expect(nextPath('/sitters/abc', '/account')).toBe('/sitters/abc');
    expect(nextPath('/book?sitter=abc', '/account')).toBe('/book?sitter=abc');
  });
  it.each([undefined, '', '//evil.com', 'https://evil.com', '/\\evil.com', 'javascript:1'])(
    'falls back for %s',
    (bad) => {
      expect(nextPath(bad, '/account')).toBe('/account');
    },
  );
});

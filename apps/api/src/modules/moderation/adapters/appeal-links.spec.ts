import { describe, expect, it } from 'vitest';
import { AppealLinks } from './appeal-links.js';

const links = new AppealLinks('a-secret-that-is-long-enough-for-tests');
const now = new Date('2026-12-12T10:00:00Z');
const week = new Date(now.getTime() + 7 * 24 * 3600 * 1000);

describe('appeal links', () => {
  it('give back the suspension they were made for', () => {
    expect(links.read(links.token('abc', week), now)).toBe('abc');
  });

  it('stop working when the week is over', () => {
    const late = new Date(week.getTime() + 1);
    expect(links.read(links.token('abc', week), late)).toBeNull();
  });

  it('cannot be changed to point at another suspension or last longer', () => {
    const [, expires, signature] = links.token('abc', week).split('.');
    expect(links.read(`other.${expires}.${signature}`, now)).toBeNull();
    expect(
      links.read(
        `abc.${(Number.parseInt(expires ?? '', 36) + 1000).toString(36)}.${signature}`,
        now,
      ),
    ).toBeNull();
    expect(links.read('abc.1.x', now)).toBeNull();
    expect(links.read('', now)).toBeNull();
    expect(links.read('a.b.c.d', now)).toBeNull();
  });

  it('are short enough to travel in a route', () => {
    expect(links.token('0b2f6d3e-5f3a-4a56-9a64-3d0f5f0f0a11', week).length).toBeLessThan(100);
  });

  it('are not valid with another secret', () => {
    const other = new AppealLinks('another-secret-that-is-long-enough-too');
    expect(other.read(links.token('abc', week), now)).toBeNull();
  });
});

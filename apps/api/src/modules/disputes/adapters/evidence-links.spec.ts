import { describe, expect, it } from 'vitest';
import { EvidenceLinks } from './evidence-links.js';

const links = new EvidenceLinks('a-secret-that-is-at-least-32-characters', 10);
const now = new Date('2027-03-14T10:00:00Z');

const query = (path: string) => {
  const url = new URL(path, 'http://api');
  return {
    expires: url.searchParams.get('expires') ?? undefined,
    signature: url.searchParams.get('signature') ?? undefined,
  };
};

describe('evidence links', () => {
  it('open the picture they were made for, for ten minutes', () => {
    const { expires, signature } = query(links.path('b1', 'p1', now));
    const minutes = (n: number) => new Date(now.getTime() + n * 60_000);
    expect(links.valid('b1', 'p1', expires, signature, minutes(9))).toBe(true);
    expect(links.valid('b1', 'p1', expires, signature, minutes(11))).toBe(false);
  });

  it('are made for one picture only', () => {
    const { expires, signature } = query(links.path('b1', 'p1', now));
    expect(links.valid('b1', 'p2', expires, signature, now)).toBe(false);
    expect(links.valid('b2', 'p1', expires, signature, now)).toBe(false);
  });

  it('cannot be stretched or forged', () => {
    const { expires, signature } = query(links.path('b1', 'p1', now));
    const later = String(Number(expires) + 3_600_000);
    expect(links.valid('b1', 'p1', later, signature, now)).toBe(false);
    const last = signature?.at(-1) === '0' ? '1' : '0';
    expect(links.valid('b1', 'p1', expires, `${signature?.slice(0, -1)}${last}`, now)).toBe(false);
    expect(links.valid('b1', 'p1', expires, 'short', now)).toBe(false);
    expect(links.valid('b1', 'p1', undefined, undefined, now)).toBe(false);
    expect(links.valid('b1', 'p1', 'abc', signature, now)).toBe(false);
  });

  it('do not work with another secret', () => {
    const other = new EvidenceLinks('another-secret-that-is-at-least-32-chars', 10);
    const { expires, signature } = query(other.path('b1', 'p1', now));
    expect(links.valid('b1', 'p1', expires, signature, now)).toBe(false);
  });
});

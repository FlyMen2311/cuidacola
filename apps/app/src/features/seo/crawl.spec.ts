import { describe, expect, it } from 'vitest';

import { robots, sitemapXml } from './crawl';

/** A `robots.txt` rule as a crawler reads it: a prefix, or the whole path with a closing `$`. */
const blocks = (txt: string, path: string) =>
  txt
    .split('\n')
    .filter((line) => line.startsWith('Disallow: '))
    .map((line) => line.slice('Disallow: '.length))
    .some((rule) => (rule.endsWith('$') ? path === rule.slice(0, -1) : path.startsWith(rule)));

describe('robots.txt', () => {
  const txt = robots('https://example.org');

  it('keeps the public pages open', () => {
    for (const path of [
      '/',
      '/search',
      '/sign-in',
      '/sign-up',
      '/sitters/abc',
      '/sitters/map-test-1',
    ]) {
      expect(blocks(txt, path), path).toBe(false);
    }
  });

  it('keeps the screens that need an account out', () => {
    for (const path of [
      '/account',
      '/admin',
      '/bookings',
      '/bookings/abc',
      '/book',
      '/chat',
      '/pets',
      '/profile',
      '/sitter',
      '/gallery',
    ]) {
      expect(blocks(txt, path), path).toBe(true);
    }
  });

  it('announces the sitemap', () => {
    expect(txt).toContain('Sitemap: https://example.org/sitemap.xml');
  });
});

describe('sitemap.xml', () => {
  it('lists the home, the search and every sitter, with what changes escaped', () => {
    const xml = sitemapXml('https://example.org', [
      { id: 'abc', updatedAt: '2026-12-12T10:00:00.000Z' },
      { id: 'a&b<c', updatedAt: '2026-12-11T10:00:00.000Z' },
    ]);
    expect(xml).toContain('<loc>https://example.org/</loc>');
    expect(xml).toContain('<loc>https://example.org/search</loc>');
    expect(xml).toContain(
      '<loc>https://example.org/sitters/abc</loc><lastmod>2026-12-12T10:00:00.000Z</lastmod>',
    );
    // An id is a path: encoded for the address, and then escaped for the XML.
    expect(xml).toContain('/sitters/a%26b%3Cc</loc>');
    expect(xml).not.toContain('a&b<c');
  });
});

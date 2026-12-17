const xmlEscape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The sitemap of the public pages: the home, the search and one page per public sitter. */
export function sitemapXml(site: string, sitters: { id: string; updatedAt: string }[]): string {
  const entry = (path: string, changed?: string) =>
    `  <url><loc>${xmlEscape(site + path)}</loc>${changed ? `<lastmod>${changed}</lastmod>` : ''}</url>`;
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    entry('/'),
    entry('/search'),
    ...sitters.map((one) => entry(`/sitters/${encodeURIComponent(one.id)}`, one.updatedAt)),
    '</urlset>',
    '',
  ].join('\n');
}

/** Screens that need an account: not worth a visit from a crawler, and they say `noindex` anyway. */
const PRIVATE = [
  '/account',
  '/admin',
  '/bookings',
  '/book',
  '/chat',
  '/data',
  '/gallery',
  '/goodbye',
  '/pet',
  '/pets',
  '/profile',
  // Only this one screen: a rule is a prefix, and `/sitters/…` are the public pages.
  '/sitter$',
  '/forgot-password',
  '/reset-password',
];

export const robots = (site: string) =>
  [
    'User-agent: *',
    'Allow: /',
    ...PRIVATE.map((path) => `Disallow: ${path}`),
    '',
    `Sitemap: ${site}/sitemap.xml`,
    '',
  ].join('\n');

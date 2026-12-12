import { buildSitemap, siteOf } from '../features/seo/sitemap';

/** `/sitemap.xml`: how search engines find every public sitter page. */
export async function GET(request: Request) {
  const xml = await buildSitemap(siteOf(request));
  // Without the API there is nothing true to say: a crawler tries again later.
  if (!xml)
    return new Response('Sitemap unavailable', { status: 503, headers: { 'Retry-After': '300' } });
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}

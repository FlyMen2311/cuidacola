import { robots } from '../features/seo/crawl';
import { siteOf } from '../features/seo/sitemap';

/** `/robots.txt`: the screens that need an account stay out, and the sitemap is announced. */
export function GET(request: Request) {
  return new Response(robots(siteOf(request)), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}

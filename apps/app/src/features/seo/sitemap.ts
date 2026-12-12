import { sitemap } from '@cuidacola/api-client';

import { API_URL } from '../profile/api';
import { sitemapXml } from './crawl';
import { SITE_URL } from './site';

/** The server reaches the API by its own address, which is not always the one the browser uses. */
const SERVER_API_URL = process.env.API_INTERNAL_URL ?? API_URL;

/** Where the web is, as the sitemap and `robots.txt` say it: the configured address or the request's. */
export const siteOf = (request: Request) => SITE_URL || new URL(request.url).origin;

/** The sitemap, or null while the API does not answer: there is nothing true to say without it. */
export async function buildSitemap(site: string): Promise<string | null> {
  try {
    const { data } = await sitemap({ baseUrl: SERVER_API_URL });
    return data ? sitemapXml(site, data.sitters) : null;
  } catch {
    return null;
  }
}

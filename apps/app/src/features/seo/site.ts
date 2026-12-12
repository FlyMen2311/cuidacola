import type { Metadata } from 'expo-server';

/** Where the web lives, for canonical addresses and social cards; unset in development. */
export const SITE_URL = process.env.PUBLIC_SITE_URL?.replace(/\/$/, '') ?? '';

export const SITE_NAME = 'Cuidacola';

/** Screens that need an account (or hold something private) stay out of search engines. */
export const noindex = (title: string): Metadata => ({
  title: `${title} · ${SITE_NAME}`,
  robots: { index: false, follow: false },
});

/** A public screen: its own title and, when it has one, its description. */
export const page = (title: string, description?: string): Metadata => ({
  title: `${title} · ${SITE_NAME}`,
  ...(description ? { description } : {}),
});

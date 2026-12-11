import type { Href } from 'expo-router';

/** Where to go after signing in: only paths inside the app, never another site. */
export function nextPath(next: string | undefined, fallback: Href): Href {
  return next && /^\/(?!\/)[\w\-/[\]?=&.%]*$/.test(next) ? (next as Href) : fallback;
}

import { Platform } from 'react-native';
import type { z } from 'zod';

import { searchSchema } from './schema';

const KEY = 'cuidacola.search';

type Wishes = z.input<typeof searchSchema>;
/** What a link asked for, and whose session it was (`null` without one). */
type From = { link: string; who: string | null };

/** Only a browser reloads; and it may refuse to store anything, which is no reason to fail. */
const inTab = <T>(use: (storage: Storage) => T): T | null => {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  try {
    return use(window.sessionStorage);
  } catch {
    return null;
  }
};

/**
 * The last search, kept in this tab so that reloading brings it back (spec 033, D4). A postal code is
 * personal: it stays out of the address (spec 020, D1), and goes away with the tab or with the session.
 */
export function keepSearch(wishes: Wishes, from: From): void {
  inTab((storage) => storage.setItem(KEY, JSON.stringify({ wishes, ...from })));
}

export function forgetSearch(): void {
  inTab((storage) => storage.removeItem(KEY));
}

/** Nothing when it was asked from another link, which is a new question, or by someone who is no longer here. */
export function keptSearch({ link, who }: From): Wishes | null {
  const kept = inTab((storage) => JSON.parse(storage.getItem(KEY) ?? 'null'));
  if (!kept) return null;
  if (kept.who !== null && kept.who !== who) {
    forgetSearch();
    return null;
  }
  return kept.link === link && searchSchema.safeParse(kept.wishes).success ? kept.wishes : null;
}

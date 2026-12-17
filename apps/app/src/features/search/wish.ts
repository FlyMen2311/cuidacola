import type { Wish } from './schema';

/**
 * What was asked on the welcome screen, on its way to the search (spec 020, D1). It stays in the
 * memory and not in the address: a postal code is personal, and an address ends up in the history
 * and in the logs.
 */
let left: Wish | null = null;

export function leaveWish(wish: Wish): void {
  left = wish;
}

/** Only once. */
export function takeWish(): Wish | null {
  const wish = left;
  left = null;
  return wish;
}

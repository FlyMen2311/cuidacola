import type { PublicSitter } from './api';

/**
 * What the server already knew about the sitter when it rendered the page: `undefined` when there
 * was no server (a phone, or a page reached by navigating inside the app) and `null` when there is
 * no such public sitter. Only the web has a server; see `use-sitter-seed.web.ts`.
 */
export function useSitterSeed(): PublicSitter | null | undefined {
  return undefined;
}

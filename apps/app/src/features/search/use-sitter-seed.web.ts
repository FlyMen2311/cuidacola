import { useLoaderData } from 'expo-router';

import type { PublicSitter } from './api';

/** Web: the page is rendered on the server with the sitter already loaded (spec 005, FR-011). */
export function useSitterSeed(): PublicSitter | null | undefined {
  const data = useLoaderData() as { sitter: PublicSitter | null } | undefined;
  return data?.sitter;
}

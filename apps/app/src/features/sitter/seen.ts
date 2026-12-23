type Seen = 'seen' | 'needsPhoto' | 'needsOffer' | 'needsBoth';

/**
 * Whether a sitter comes out in the search, or what is missing: what `drizzle-sitter-repository.ts` asks for.
 * Null when it cannot be told yet, or when the team hid them, which has a notice of its own (spec 041).
 */
export function seenInSearch({
  hasPhoto,
  hasOffer,
  hidden,
}: {
  hasPhoto: boolean;
  /** Null until it is loaded. */
  hasOffer: boolean | null;
  hidden: boolean;
}): Seen | null {
  if (hidden || hasOffer === null) return null;
  if (hasPhoto) return hasOffer ? 'seen' : 'needsOffer';
  return hasOffer ? 'needsPhoto' : 'needsBoth';
}

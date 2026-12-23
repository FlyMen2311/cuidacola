import { describe, expect, it } from 'vitest';
import { seenInSearch } from './seen';

const ready = { hasPhoto: true, hasOffer: true, hidden: false };

describe('whether a sitter is seen in the search', () => {
  it('is seen with a photo and an offer', () => {
    expect(seenInSearch(ready)).toBe('seen');
  });

  it.each([
    [{ hasPhoto: false, hasOffer: false }, 'needsBoth'],
    [{ hasPhoto: false }, 'needsPhoto'],
    [{ hasOffer: false }, 'needsOffer'],
  ] as const)('says what is missing: %o', (missing, answer) => {
    expect(seenInSearch({ ...ready, ...missing })).toBe(answer);
  });

  it('says nothing until the offer is known', () => {
    expect(seenInSearch({ ...ready, hasOffer: null })).toBeNull();
    expect(seenInSearch({ ...ready, hasPhoto: false, hasOffer: null })).toBeNull();
  });

  it('leaves it to the notice of the team when they are hidden', () => {
    expect(seenInSearch({ ...ready, hidden: true })).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import { offerProblem, type SitterOffer, tidy } from './sitter-offer.js';

const offer: SitterOffer = {
  description: '  Tengo un patio grande y paso las tardes en casa.  ',
  prices: { boarding: 1800, visits: null, walks: null },
  pets: ['cat', 'dog', 'cat'],
  dogSizes: ['large', 'small'],
  maxPets: 2,
  weekdays: [6, 1, 6],
};

describe('sitter offer', () => {
  it('accepts a complete offer', () => {
    expect(offerProblem(offer)).toBeNull();
  });

  it('needs at least one priced service', () => {
    const none = { boarding: null, visits: null, walks: null };
    expect(offerProblem({ ...offer, prices: none })).toBe('NO_SERVICE');
  });

  it('needs the dog sizes only when dogs are accepted', () => {
    expect(offerProblem({ ...offer, dogSizes: [] })).toBe('NO_DOG_SIZE');
    expect(offerProblem({ ...offer, pets: ['cat'], dogSizes: [] })).toBeNull();
  });

  it('drops repeats and orders the lists', () => {
    expect(tidy(offer)).toMatchObject({
      description: 'Tengo un patio grande y paso las tardes en casa.',
      pets: ['dog', 'cat'],
      dogSizes: ['small', 'large'],
      weekdays: [1, 6],
    });
  });

  it('forgets dog sizes when dogs are not accepted', () => {
    expect(tidy({ ...offer, pets: ['cat'] }).dogSizes).toEqual([]);
  });
});

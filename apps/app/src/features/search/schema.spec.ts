import { describe, expect, it } from 'vitest';

import { searchSchema } from './schema';

const typed = {
  postalCode: ' 46006 ',
  service: '',
  pet: '',
  dogSize: '',
  radiusKm: '25',
  sort: 'best',
  maxPrice: '',
};

describe('search form', () => {
  it('leaves out whatever was not chosen', () => {
    expect(searchSchema.parse(typed)).toEqual({ postalCode: '46006', radiusKm: 25, sort: 'best' });
  });

  it('drops filters that no longer apply', () => {
    const query = searchSchema.parse({ ...typed, pet: 'cat', dogSize: 'large', maxPrice: '10' });
    expect(query).toEqual({ postalCode: '46006', radiusKm: 25, sort: 'best', pet: 'cat' });
  });

  it('sends the price in cents with its service', () => {
    const query = searchSchema.parse({ ...typed, service: 'walks', maxPrice: '9,50' });
    expect(query).toMatchObject({ service: 'walks', maxPriceCents: 950 });
  });

  it('points out an incomplete postal code', () => {
    const result = searchSchema.safeParse({ ...typed, postalCode: '460' });
    expect(result.error?.issues[0]?.message).toBe('postalCode');
  });
});

import { describe, expect, it } from 'vitest';
import { shownPrice } from './shown-price';

const prices = { boarding: 2500, visits: 1200, walks: 950 };

describe('the price that is shown of a sitter (spec 020, D3)', () => {
  it('is that of the service someone looks for', () => {
    expect(shownPrice(prices, 'boarding')).toEqual({
      cents: 2500,
      service: 'boarding',
      from: false,
    });
  });

  it('is the lowest one, as a start, when they look for anything', () => {
    expect(shownPrice(prices)).toEqual({ cents: 950, service: 'walks', from: true });
    expect(shownPrice({ boarding: 2500, visits: null, walks: null })).toEqual({
      cents: 2500,
      service: 'boarding',
      from: true,
    });
  });

  it('is the lowest one when they do not give that service', () => {
    const only = { boarding: null, visits: 1200, walks: null };
    expect(shownPrice(only, 'walks')).toEqual({ cents: 1200, service: 'visits', from: true });
  });

  it('is nothing without prices', () => {
    expect(shownPrice({ boarding: null, visits: null, walks: null })).toBeNull();
  });
});

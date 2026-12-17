import { describe, expect, it } from 'vitest';
import { euros } from './money';
import { offerSchema } from './schema';

const typed = {
  description: 'Tengo un patio grande y paso las tardes en casa.',
  services: {
    boarding: { on: true, price: '18' },
    visits: { on: false, price: '' },
    walks: { on: true, price: '9,50' },
  },
  pets: ['dog' as const],
  dogSizes: ['small' as const],
  maxPets: '2',
  weekdays: ['1'],
};

const only = (boarding: { on: boolean; price: string }) => ({
  services: { boarding, visits: { on: false, price: '' }, walks: { on: false, price: '' } },
});

const problems = (change: object) =>
  offerSchema.safeParse({ ...typed, ...change }).error?.issues.map((issue) => issue.message) ?? [];

describe('sitter offer form', () => {
  it('turns typed prices into cents', () => {
    expect(offerSchema.parse(typed).services).toEqual({ boarding: 1800, visits: null, walks: 950 });
  });

  it('does not send nor check the price of a service that is off', () => {
    const services = { ...typed.services, boarding: { on: false, price: 'veinte' } };
    expect(offerSchema.parse({ ...typed, services }).services.boarding).toBeNull();
  });

  it.each([
    [only({ on: true, price: '0,50' }), 'price'],
    [only({ on: true, price: '501' }), 'price'],
    [only({ on: true, price: 'veinte' }), 'price'],
    [only({ on: true, price: '' }), 'price'],
    [only({ on: false, price: '18' }), 'noService'],
    [{ dogSizes: [] }, 'dogSizes'],
    [{ maxPets: '11' }, 'maxPets'],
  ])('points out %o', (change, problem) => {
    expect(problems(change)).toContain(problem);
  });

  it('writes money the Spanish way', () => {
    expect([euros(1800), euros(950)]).toEqual(['18\u00a0€', '9,50\u00a0€']);
  });
});

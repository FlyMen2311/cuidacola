import { describe, expect, it } from 'vitest';
import { euros } from './money';
import { offerSchema } from './schema';

const typed = {
  description: 'Tengo un patio grande y paso las tardes en casa.',
  boarding: '18',
  visits: '',
  walks: '9,50',
  pets: ['dog' as const],
  dogSizes: ['small' as const],
  maxPets: '2',
  weekdays: ['1'],
};

const problems = (change: object) =>
  offerSchema.safeParse({ ...typed, ...change }).error?.issues.map((issue) => issue.message) ?? [];

describe('sitter offer form', () => {
  it('turns typed prices into cents and empty ones into not offered', () => {
    expect(offerSchema.parse(typed)).toMatchObject({ boarding: 1800, visits: null, walks: 950 });
  });

  it.each([
    [{ boarding: '0,50' }, 'price'],
    [{ boarding: '501' }, 'price'],
    [{ boarding: 'veinte' }, 'price'],
    [{ boarding: '', walks: '' }, 'noService'],
    [{ dogSizes: [] }, 'dogSizes'],
    [{ maxPets: '11' }, 'maxPets'],
  ])('points out %o', (change, problem) => {
    expect(problems(change)).toContain(problem);
  });

  it('writes money the Spanish way', () => {
    expect([euros(1800), euros(950)]).toEqual(['18\u00a0€', '9,50\u00a0€']);
  });
});

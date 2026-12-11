import { describe, expect, it } from 'vitest';
import { type PetData, petProblem, tidy } from './pet.js';

const dog: PetData = {
  name: ' Toby ',
  species: 'dog',
  size: 'medium',
  birthYear: 2020,
  notes: '  ',
};

describe('pet', () => {
  it('accepts a complete one', () => {
    expect(petProblem(dog, 2026)).toBeNull();
  });

  it('needs the size of a dog only', () => {
    expect(petProblem({ ...dog, size: null }, 2026)).toBe('SIZE_REQUIRED');
    expect(petProblem({ ...dog, species: 'cat', size: null }, 2026)).toBeNull();
  });

  it.each([1900, 2027])('refuses to be born in %i', (birthYear) => {
    expect(petProblem({ ...dog, birthYear }, 2026)).toBe('BIRTH_YEAR');
  });

  it('trims texts and drops what does not apply', () => {
    expect(tidy(dog)).toMatchObject({ name: 'Toby', notes: null });
    expect(tidy({ ...dog, species: 'cat' }).size).toBeNull();
  });
});

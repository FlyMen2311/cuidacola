export const SPECIES = ['dog', 'cat', 'other'] as const;
export const SIZES = ['small', 'medium', 'large'] as const;
export const MAX_PETS_PER_OWNER = 20;
export const OLDEST_BIRTH_YEAR = 1950;

export type Species = (typeof SPECIES)[number];
export type Size = (typeof SIZES)[number];

export interface PetData {
  name: string;
  species: Species;
  /** Only dogs have one. */
  size: Size | null;
  birthYear: number | null;
  notes: string | null;
}

export interface Pet extends PetData {
  id: string;
  photoKey: string | null;
}

export type PetProblem = 'SIZE_REQUIRED' | 'BIRTH_YEAR';

export function petProblem(pet: PetData, thisYear: number): PetProblem | null {
  if (pet.species === 'dog' && !pet.size) return 'SIZE_REQUIRED';
  const year = pet.birthYear;
  if (year !== null && (year < OLDEST_BIRTH_YEAR || year > thisYear)) return 'BIRTH_YEAR';
  return null;
}

export function tidy(pet: PetData): PetData {
  return {
    ...pet,
    name: pet.name.trim(),
    size: pet.species === 'dog' ? pet.size : null,
    notes: pet.notes?.trim() || null,
  };
}

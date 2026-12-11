import { pet } from '../../../database/schema.js';
import type { Pet, Size, Species } from '../domain/pet.js';

export const petColumns = {
  id: pet.id,
  name: pet.name,
  species: pet.species,
  size: pet.size,
  birthYear: pet.birthYear,
  notes: pet.notes,
  photoKey: pet.photoKey,
};

export const toPet = (
  row: Omit<Pet, 'species' | 'size'> & { species: string; size: string | null },
) => ({ ...row, species: row.species as Species, size: row.size as Size | null }) satisfies Pet;

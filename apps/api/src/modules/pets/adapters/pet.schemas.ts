import { z } from 'zod';
import { photoPath } from '../../media/adapters/photo-path.js';
import { type Pet, SIZES, SPECIES } from '../domain/pet.js';

export const petBody = z.strictObject({
  name: z.string().trim().min(1).max(40),
  species: z.enum(SPECIES),
  size: z.enum(SIZES).nullable(),
  birthYear: z.number().int().nullable(),
  notes: z.string().max(1000).nullable(),
});

export const petResponse = z.object({
  id: z.string(),
  name: z.string(),
  species: z.enum(SPECIES),
  size: z.enum(SIZES).nullable(),
  birthYear: z.number().nullable(),
  notes: z.string().nullable(),
  photo: z.string().nullable(),
});

export const petListResponse = z.object({ pets: z.array(petResponse) });

export const shownPet = ({ photoKey, ...pet }: Pet) => ({
  ...pet,
  photo: photoKey && photoPath(photoKey),
});

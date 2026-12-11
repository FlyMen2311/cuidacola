import { z } from 'zod';
import {
  DOG_SIZES,
  MAX_DESCRIPTION,
  MAX_PETS_AT_ONCE,
  MAX_PRICE_CENTS,
  MIN_DESCRIPTION,
  MIN_PRICE_CENTS,
  PETS,
} from '../domain/sitter-offer.js';

const price = z.number().int().min(MIN_PRICE_CENTS).max(MAX_PRICE_CENTS).nullable();
const pets = z.array(z.enum(PETS));
const dogSizes = z.array(z.enum(DOG_SIZES));

export const offerBody = z.strictObject({
  description: z.string().trim().min(MIN_DESCRIPTION).max(MAX_DESCRIPTION),
  prices: z.strictObject({ boarding: price, visits: price, walks: price }),
  pets: pets.min(1).max(10),
  dogSizes: dogSizes.max(10),
  maxPets: z.number().int().min(1).max(MAX_PETS_AT_ONCE),
  weekdays: z.array(z.number().int().min(1).max(7)).min(1).max(14),
});

export const offerResponse = z.object({
  description: z.string(),
  prices: z.object({
    boarding: z.number().nullable(),
    visits: z.number().nullable(),
    walks: z.number().nullable(),
  }),
  pets,
  dogSizes,
  maxPets: z.number(),
  weekdays: z.array(z.number()),
});

export const myOfferResponse = z.object({ offer: offerResponse.nullable() });

export const publicSitterResponse = offerResponse.extend({
  id: z.string(),
  firstName: z.string(),
  lastInitial: z.string(),
  city: z.string(),
  photo: z.string().nullable(),
});

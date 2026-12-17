import type { SearchSittersData } from '@cuidacola/api-client';
import { z } from 'zod';

import { price } from '../sitter/schema';

const optional = <const T extends [string, ...string[]]>(values: T) =>
  z.enum(values).or(z.literal(''));

const postalCode = z
  .string()
  .trim()
  .regex(/^\d{5}$/, 'postalCode');

/** The search of the welcome screen: the two questions that matter, with the rules of the whole form. */
export const homeSchema = z.object({
  postalCode,
  service: z.enum(['boarding', 'visits', 'walks']),
});
export type Wish = z.infer<typeof homeSchema>;

/** The search form, turned into what the server expects. Empty means "any". */
export const searchSchema = z
  .object({
    postalCode,
    service: optional(['boarding', 'visits', 'walks']),
    pet: optional(['dog', 'cat', 'other']),
    dogSize: optional(['small', 'medium', 'large']),
    radiusKm: z.enum(['5', '10', '25', '50']),
    sort: z.enum(['best', 'distance', 'rating']),
    maxPrice: price,
  })
  .transform(({ postalCode, service, pet, dogSize, radiusKm, sort, maxPrice }) => {
    const query: SearchSittersData['query'] = {
      postalCode,
      radiusKm: Number(radiusKm) as 5 | 10 | 25 | 50,
      sort,
    };
    if (service) query.service = service;
    if (pet) query.pet = pet;
    if (pet === 'dog' && dogSize) query.dogSize = dogSize;
    // A price only means something for a given service.
    if (service && maxPrice !== null) query.maxPriceCents = maxPrice;
    return query;
  });

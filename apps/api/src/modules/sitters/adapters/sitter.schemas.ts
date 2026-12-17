import { z } from 'zod';
import { galleryPhotoResponse } from '../../gallery/adapters/gallery.schemas.js';
import {
  DOG_SIZES,
  MAX_DESCRIPTION,
  MAX_PETS_AT_ONCE,
  MAX_PRICE_CENTS,
  MIN_DESCRIPTION,
  MIN_PRICE_CENTS,
  PETS,
  SERVICES,
} from '../domain/sitter-offer.js';
import { DEFAULT_RADIUS_KM, RADII_KM, SORTS, SPAIN } from '../domain/sitter-search.js';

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
  rating: z.object({ average: z.number(), count: z.number() }).nullable(),
  /** The last year: of the bookings this sitter accepted, how many they cancelled. */
  cancellations: z.object({ cancelled: z.number(), accepted: z.number() }),
  /** Their home and their care, the main photo first. Empty when there are none. */
  gallery: z.array(galleryPhotoResponse),
});

// Everything in a query string arrives as text.
export const searchQuery = z
  .strictObject({
    postalCode: z
      .string()
      .regex(/^\d{5}$/)
      .optional(),
    lat: z.coerce.number().min(SPAIN.lat[0]).max(SPAIN.lat[1]).optional(),
    lng: z.coerce.number().min(SPAIN.lng[0]).max(SPAIN.lng[1]).optional(),
    radiusKm: z.coerce
      .number()
      .refine((km) => (RADII_KM as readonly number[]).includes(km))
      .default(DEFAULT_RADIUS_KM),
    service: z.enum(SERVICES).optional(),
    pet: z.enum(PETS).optional(),
    dogSize: z.enum(DOG_SIZES).optional(),
    maxPriceCents: z.coerce.number().int().min(MIN_PRICE_CENTS).max(MAX_PRICE_CENTS).optional(),
    sort: z.enum(SORTS).default('best'),
    page: z.coerce.number().int().min(1).max(500).default(1),
  })
  // Either a postal code or a point on the map, never both and never half a point.
  .refine(
    (q) =>
      (q.postalCode !== undefined) !== (q.lat !== undefined && q.lng !== undefined) &&
      (q.lat === undefined) === (q.lng === undefined),
  );

export const sitemapResponse = z.object({
  sitters: z.array(z.object({ id: z.string(), updatedAt: z.string() })),
});

export const searchResponse = z.object({
  hasMore: z.boolean(),
  sitters: z.array(
    publicSitterResponse
      .pick({
        id: true,
        firstName: true,
        lastInitial: true,
        city: true,
        photo: true,
        prices: true,
        pets: true,
        rating: true,
      })
      .extend({
        /** The first photo of their home, small; null when there are none. The face goes instead. */
        home: z
          .object({
            photo: z.string(),
            /** Of the large one, which has the same proportions: to leave its place before it loads. */
            width: z.number(),
            height: z.number(),
          })
          .nullable(),
        distanceKm: z.number(),
        /** Where to draw them: a circle near, but not on, their postal code. */
        area: z.object({ lat: z.number(), lng: z.number(), radiusM: z.number() }),
      }),
  ),
});

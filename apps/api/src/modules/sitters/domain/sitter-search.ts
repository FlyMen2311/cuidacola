import type { DogSize, Pet, Service, SitterOffer } from './sitter-offer.js';

export const RADII_KM = [5, 10, 25, 50] as const;
export const DEFAULT_RADIUS_KM = 25;
export const PAGE_SIZE = 20;
/** Recommended mixes rating and distance; the others are what they say. */
export const SORTS = ['best', 'distance', 'rating'] as const;
export type Sort = (typeof SORTS)[number];

export interface SitterSearch {
  postalCode: string;
  radiusKm: number;
  service?: Service;
  pet?: Pet;
  /** Only means something when looking for a dog. */
  dogSize?: DogSize;
  /** Applies to the chosen service. */
  maxPriceCents?: number;
  sort: Sort;
  page: number;
}

export interface Found {
  id: string;
  firstName: string;
  lastName: string;
  city: string;
  photoKey: string;
  meters: number;
  /** Where the postal code really is. Stays inside the server: see `sitterArea`. */
  postalCode: string;
  lat: number;
  lng: number;
  prices: SitterOffer['prices'];
  pets: Pet[];
  /** Null while nobody has rated them. */
  rating: { average: number; count: number } | null;
}

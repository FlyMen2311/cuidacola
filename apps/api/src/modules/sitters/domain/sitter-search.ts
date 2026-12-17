import type { DogSize, Pet, Service, SitterOffer } from './sitter-offer.js';

export const RADII_KM = [5, 10, 25, 50] as const;
export const DEFAULT_RADIUS_KM = 25;
export const PAGE_SIZE = 20;
/** A sitemap lists at most 50,000 addresses; beyond that it needs an index of sitemaps. */
export const SITEMAP_LIMIT = 50_000;
/** Recommended mixes rating and distance; the others are what they say. */
export const SORTS = ['best', 'distance', 'rating'] as const;
export type Sort = (typeof SORTS)[number];

/** Mainland Spain, the Balearics, the Canaries, Ceuta and Melilla: nothing else is looked up. */
export const SPAIN = { lat: [27, 44.5], lng: [-19, 5.5] } as const;
/** Where a point on the map is rounded to (about 1.1 km), see `snap`. */
const SNAP_DEGREES = 0.01;

/**
 * A search starts at a postal code or at a point on the map. The point is rounded so that
 * asking again and again from slightly different places, with a radius of kilometres, cannot
 * home in on where a sitter's postal code is: FR-002 keeps the code private.
 */
export type Origin = { postalCode: string } | { lat: number; lng: number };

export function snap(lat: number, lng: number): { lat: number; lng: number } {
  const round = (degrees: number) => Math.round(degrees / SNAP_DEGREES) * SNAP_DEGREES;
  return { lat: Number(round(lat).toFixed(2)), lng: Number(round(lng).toFixed(2)) };
}

export interface SitterSearch {
  origin: Origin;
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
  /** The first photo of their gallery; null when there are none. */
  home: { photoKey: string; width: number; height: number } | null;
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

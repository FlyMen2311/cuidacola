import type { DogSize, Pet, Service, SitterOffer } from './sitter-offer.js';

export const RADII_KM = [5, 10, 25, 50] as const;
export const DEFAULT_RADIUS_KM = 25;
export const PAGE_SIZE = 20;

export interface SitterSearch {
  postalCode: string;
  radiusKm: number;
  service?: Service;
  pet?: Pet;
  /** Only means something when looking for a dog. */
  dogSize?: DogSize;
  /** Applies to the chosen service. */
  maxPriceCents?: number;
  page: number;
}

export interface Found {
  id: string;
  firstName: string;
  lastName: string;
  city: string;
  photoKey: string;
  meters: number;
  prices: SitterOffer['prices'];
  pets: Pet[];
}

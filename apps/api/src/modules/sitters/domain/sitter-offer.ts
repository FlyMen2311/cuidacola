export const SERVICES = ['boarding', 'visits', 'walks'] as const;
export const PETS = ['dog', 'cat', 'other'] as const;
export const DOG_SIZES = ['small', 'medium', 'large'] as const;
/** 1 is Monday, as in ISO 8601. */
export const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;

export type Service = (typeof SERVICES)[number];
export type Pet = (typeof PETS)[number];
export type DogSize = (typeof DOG_SIZES)[number];

export const MIN_PRICE_CENTS = 100;
export const MAX_PRICE_CENTS = 50_000;
export const MIN_DESCRIPTION = 40;
export const MAX_DESCRIPTION = 1000;
export const MAX_PETS_AT_ONCE = 10;

export interface SitterOffer {
  description: string;
  /** Cents per night, visit or walk; null when the service is not offered. */
  prices: Record<Service, number | null>;
  pets: Pet[];
  dogSizes: DogSize[];
  maxPets: number;
  weekdays: number[];
}

export type OfferProblem = 'NO_SERVICE' | 'NO_DOG_SIZE';

/** The rules that involve more than one field. */
export function offerProblem(offer: SitterOffer): OfferProblem | null {
  if (SERVICES.every((service) => offer.prices[service] === null)) return 'NO_SERVICE';
  if (offer.pets.includes('dog') && offer.dogSizes.length === 0) return 'NO_DOG_SIZE';
  return null;
}

/** Without repeats, in a stable order, and with no dog sizes for someone who takes no dogs. */
export function tidy(offer: SitterOffer): SitterOffer {
  const pick = <T>(all: readonly T[], chosen: T[]) => all.filter((one) => chosen.includes(one));
  const pets = pick(PETS, offer.pets);
  return {
    ...offer,
    description: offer.description.trim(),
    pets,
    dogSizes: pets.includes('dog') ? pick(DOG_SIZES, offer.dogSizes) : [],
    weekdays: pick<number>(WEEKDAYS, offer.weekdays),
  };
}

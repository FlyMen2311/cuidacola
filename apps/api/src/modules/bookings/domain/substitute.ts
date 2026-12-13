import type { SitterOffer } from '../../sitters/domain/sitter-offer.js';
import { type Booking, daysOf, hasRoom, requestProblem, type Stay } from './booking.js';

/** What a request costs: the unit price by the days and by the animals. Requests and substitutes share it. */
export function totalFor(stay: Stay, animals: number, offer: SitterOffer): number {
  const unit = offer.prices[stay.service] as number;
  return unit * daysOf(stay).length * animals;
}

/**
 * What a sitter would charge to cover the stay of a cancelled booking, or null when they cannot: it has
 * to pass the same rules as a request and leave room beside the animals already staying.
 * `differenceCents` is the new total less the cancelled one, so a dearer sitter is positive (spec 016, FR-002).
 */
export function substituteFor(
  cancelled: Booking,
  offer: SitterOffer,
  accepted: Booking[],
  now: string,
): { totalCents: number; differenceCents: number } | null {
  if (requestProblem(cancelled, cancelled.pets, offer, now) !== null) return null;
  if (!hasRoom(cancelled, accepted, offer.maxPets)) return null;
  const totalCents = totalFor(cancelled, cancelled.pets.length, offer);
  return { totalCents, differenceCents: totalCents - cancelled.totalCents };
}

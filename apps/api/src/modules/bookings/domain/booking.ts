import type {
  DogSize,
  Service,
  SitterOffer,
  Pet as Species,
} from '../../sitters/domain/sitter-offer.js';
import { addDays, isDate, weekday } from './dates.js';

export const STATUSES = ['requested', 'accepted', 'declined', 'cancelled'] as const;
export const MAX_DAYS = 60;
export const MAX_AHEAD_DAYS = 365;
export const MAX_PENDING = 10;
export const MAX_MESSAGE = 500;

export type Status = (typeof STATUSES)[number];
/** What people see: time also moves a booking on, without anyone touching it. */
export type ShownStatus = Status | 'expired' | 'completed';
export type Role = 'owner' | 'sitter';

export interface BookedPet {
  id: string;
  name: string;
  species: Species;
  size: DogSize | null;
  birthYear: number | null;
  notes: string | null;
}

export interface Stay {
  service: Service;
  /** Boarding: arrival and departure. Visits and walks: first and last day. */
  from: string;
  to: string;
}

export interface Booking extends Stay {
  id: string;
  ownerId: string;
  sitterId: string;
  status: Status;
  pets: BookedPet[];
  message: string | null;
  unitCents: number;
  totalCents: number;
  /** Only when cancelled: who, on which day (Madrid) and what the policy gave back, as decided then. */
  cancellation?: { by: Role; on: string; refundCents: number } | null;
}

/** The nights slept over, or the days with a visit or walk. */
export function daysOf({ service, from, to }: Stay): string[] {
  const days: string[] = [];
  const end = service === 'boarding' ? to : addDays(to, 1);
  for (let day = from; day < end && days.length <= MAX_DAYS; day = addDays(day, 1)) days.push(day);
  return days;
}

export type RequestProblem =
  | 'DATES'
  | 'SERVICE_NOT_OFFERED'
  | 'DAY_NOT_AVAILABLE'
  | 'PET_NOT_ACCEPTED'
  | 'TOO_MANY_PETS';

export function requestProblem(
  stay: Stay,
  pets: BookedPet[],
  offer: SitterOffer,
  now: string,
): RequestProblem | null {
  if (!isDate(stay.from) || !isDate(stay.to)) return 'DATES';
  if (stay.from < now || stay.from > addDays(now, MAX_AHEAD_DAYS)) return 'DATES';
  const days = daysOf(stay);
  if (days.length === 0 || days.length > MAX_DAYS) return 'DATES';
  if (offer.prices[stay.service] === null) return 'SERVICE_NOT_OFFERED';
  if (days.some((day) => !offer.weekdays.includes(weekday(day)))) return 'DAY_NOT_AVAILABLE';
  const accepted = (pet: BookedPet) =>
    offer.pets.includes(pet.species) &&
    (pet.species !== 'dog' || (pet.size !== null && offer.dogSizes.includes(pet.size)));
  if (!pets.every(accepted)) return 'PET_NOT_ACCEPTED';
  if (pets.length > offer.maxPets) return 'TOO_MANY_PETS';
  return null;
}

/** Whether the animals already staying leave room, night by night. Only boarding keeps them. */
export function hasRoom(wanted: Booking, accepted: Booking[], maxPets: number): boolean {
  if (wanted.service !== 'boarding') return true;
  return daysOf(wanted).every((night) => {
    const staying = accepted
      .filter((other) => other.service === 'boarding' && daysOf(other).includes(night))
      .reduce((total, other) => total + other.pets.length, 0);
    return staying + wanted.pets.length <= maxPets;
  });
}

export function shownStatus(booking: Booking, now: string): ShownStatus {
  if (booking.status === 'requested' && booking.from < now) return 'expired';
  if (booking.status === 'accepted' && booking.to < now) return 'completed';
  return booking.status;
}

/** What this side may do now. */
export function choices(booking: Booking, role: Role, now: string): Status[] {
  const status = shownStatus(booking, now);
  if (status === 'requested') {
    return role === 'sitter' ? ['accepted', 'declined'] : ['cancelled'];
  }
  return status === 'accepted' && booking.from > now ? ['cancelled'] : [];
}

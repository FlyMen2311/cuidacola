import type { Blocks } from '../../blocks/application/blocks.js';
import type { PayoutReadiness } from '../../payouts/application/payout-readiness.port.js';
import type { PetRepository } from '../../pets/application/pet-repository.port.js';
import type { SitterRepository } from '../../sitters/application/sitter-repository.port.js';
import type { DogSize } from '../../sitters/domain/sitter-offer.js';
import { DEFAULT_RADIUS_KM, PAGE_SIZE } from '../../sitters/domain/sitter-search.js';
import {
  type Booking,
  choices,
  hasRoom,
  type RequestProblem,
  type Role,
  requestProblem,
  type Status,
  type Stay,
} from '../domain/booking.js';
import { refundFor } from '../domain/cancellation.js';
import { madridHour, today } from '../domain/dates.js';
import { substituteFor, totalFor } from '../domain/substitute.js';
import type { BookingNotifier } from './booking-notifier.port.js';
import type { BookingRecord, BookingRepository } from './booking-repository.port.js';

export interface BookingRequest extends Stay {
  sitterId: string;
  petIds: string[];
  message: string | null;
}

export type BookingRefusal =
  | RequestProblem
  | 'PROFILE_REQUIRED'
  | 'SITTER_NOT_FOUND'
  | 'UNKNOWN_PET'
  | 'DUPLICATE_REQUEST'
  | 'TOO_MANY_PENDING'
  | 'NOT_ALLOWED'
  | 'NO_ROOM'
  | 'REFUND_CHANGED'
  | 'PAYOUTS_REQUIRED'
  | 'NOT_FOUND';

export interface Substitute {
  sitterId: string;
  firstName: string;
  lastName: string;
  city: string;
  photoKey: string;
  rating: { average: number; count: number } | null;
  totalCents: number;
  differenceCents: number;
}

/** Nobody is written to in the middle of the night to ask how it went. */
const INVITE_FROM_HOUR = 10;

export class Bookings {
  constructor(
    private readonly repository: BookingRepository,
    private readonly sitters: SitterRepository,
    private readonly pets: PetRepository,
    private readonly notifier: BookingNotifier,
    private readonly blocks: Blocks,
    private readonly payouts: PayoutReadiness,
  ) {}

  async request(
    ownerId: string,
    { sitterId, petIds, message, ...stay }: BookingRequest,
  ): Promise<{ id: string } | BookingRefusal> {
    // Names are shown to the sitter, so there has to be a profile.
    if (!(await this.sitters.find(ownerId))) return 'PROFILE_REQUIRED';
    const sitter = await this.sitters.find(sitterId);
    // Only those who can be found can be booked.
    if (sitterId === ownerId || !sitter?.visible || !sitter.offer || !sitter.photoKey) {
      return 'SITTER_NOT_FOUND';
    }
    // Whoever blocked, or was blocked, finds the sitter just as unavailable (spec 011).
    if (await this.blocks.between(ownerId, sitterId)) return 'SITTER_NOT_FOUND';
    const mine = await this.pets.list(ownerId);
    const pets = mine
      .filter((pet) => petIds.includes(pet.id))
      .map(({ photoKey: _, ...pet }) => pet);
    if (pets.length === 0 || pets.length !== new Set(petIds).size) return 'UNKNOWN_PET';

    const problem = requestProblem(stay, pets, sitter.offer, today());
    if (problem) return problem;
    // `requestProblem` has made sure the service has a price.
    const unitCents = sitter.offer.prices[stay.service] as number;
    const booking: Booking = {
      ...stay,
      id: crypto.randomUUID(),
      ownerId,
      sitterId,
      status: 'requested',
      pets,
      message: message?.trim() || null,
      unitCents,
      totalCents: totalFor(stay, pets.length, sitter.offer),
    };
    const added = await this.repository.add(booking);
    if (added !== 'ADDED') return added;
    this.notifier.notify(sitterId, booking);
    return { id: booking.id };
  }

  /**
   * Who can cover the stay of a booking its sitter cancelled, best first (spec 016). Worked out when asked,
   * because the calendars keep changing. The owner still has to ask: nothing is sent from here.
   */
  async substitutes(
    ownerId: string,
    id: string,
  ): Promise<
    | { stay: Stay & { petIds: string[] }; substitutes: Substitute[] }
    | 'NOT_FOUND'
    | 'NOT_CANCELLED_BY_SITTER'
  > {
    const found = await this.repository.find(ownerId, id);
    if (!found || found.ownerId !== ownerId) return 'NOT_FOUND';
    if (found.status !== 'cancelled' || found.cancellation?.by !== 'sitter') {
      return 'NOT_CANCELLED_BY_SITTER';
    }
    const stay = {
      service: found.service,
      from: found.from,
      to: found.to,
      petIds: found.pets.map((pet) => pet.id),
    };
    const postalCode = await this.sitters.postalCodeOf(ownerId);
    if (!postalCode) return { stay, substitutes: [] };
    const kinds = new Set(found.pets.map((pet) => pet.species));
    const sizes = new Set(found.pets.map((pet) => pet.size));
    const candidates =
      (await this.sitters.search(
        {
          origin: { postalCode },
          radiusKm: DEFAULT_RADIUS_KM,
          service: found.service,
          // The search can only ask for one kind of animal; the request rules check the rest.
          ...(kinds.size === 1 && { pet: [...kinds][0] }),
          ...(kinds.has('dog') &&
            sizes.size === 1 &&
            sizes.values().next().value && {
              dogSize: sizes.values().next().value as DogSize,
            }),
          sort: 'best',
          page: 0,
        },
        PAGE_SIZE,
        0,
      )) ?? [];
    const now = today();
    const covering: Substitute[] = [];
    for (const candidate of candidates) {
      if (candidate.id === found.sitterId || (await this.blocks.between(ownerId, candidate.id))) {
        continue;
      }
      const sitter = await this.sitters.find(candidate.id);
      if (!sitter?.visible || !sitter.offer) continue;
      const fit = substituteFor(
        found,
        sitter.offer,
        await this.repository.acceptedOf(candidate.id),
        now,
      );
      if (!fit) continue;
      covering.push({
        sitterId: candidate.id,
        firstName: candidate.firstName,
        lastName: candidate.lastName,
        city: candidate.city,
        photoKey: candidate.photoKey,
        rating: candidate.rating,
        ...fit,
      });
    }
    return { stay, substitutes: covering };
  }

  /** Reminds and tells about what went unanswered or unpaid; run on a timer, and safe to run twice: each is told once. */
  async sweep(now = new Date()): Promise<void> {
    for (const booking of await this.repository.claimAnswerReminders()) {
      this.notifier.answerReminder(booking.sitterId, booking);
    }
    for (const booking of await this.repository.claimUnanswered()) {
      this.notifier.unanswered(booking.ownerId, booking);
    }
    if (madridHour(now) >= INVITE_FROM_HOUR) {
      for (const { booking, toInvite } of await this.repository.claimCareOver()) {
        for (const userId of toInvite) this.notifier.careOver(userId, booking);
      }
    }
    for (const booking of await this.repository.claimPayReminders()) {
      this.notifier.payReminder(booking.ownerId, booking);
    }
    for (const booking of await this.repository.claimLapses()) {
      this.notifier.lapsed(booking.ownerId, booking);
      this.notifier.lapsed(booking.sitterId, booking);
    }
  }

  async list(userId: string) {
    return (await this.repository.list(userId)).map((record) => this.view(userId, record));
  }

  async find(userId: string, id: string) {
    const record = await this.repository.find(userId, id);
    return record && this.view(userId, record);
  }

  /**
   * `expectedRefundCents` is what the person saw when they were asked to confirm a cancellation of
   * paid money: if the policy has moved on since (a new day began), nothing happens and they are asked
   * again, so what they are given back is always what they agreed to (spec 010, FR-004).
   */
  async setStatus(
    userId: string,
    id: string,
    status: Status,
    expectedRefundCents?: number,
  ): Promise<BookingRefusal | null> {
    const found = await this.repository.find(userId, id);
    if (!found) return 'NOT_FOUND';
    const sitter = await this.sitters.find(found.sitterId);
    // A sitter who could not be paid must not take a booking that is going to be paid.
    if (status === 'accepted' && userId === found.sitterId && !(await this.payouts.ready(userId))) {
      return 'PAYOUTS_REQUIRED';
    }
    const changed = await this.repository.change<BookingRefusal>(
      userId,
      id,
      (booking, accepted) => {
        const role = roleOf(userId, booking);
        if (!choices(booking, role, today()).includes(status)) return 'NOT_ALLOWED';
        if (status === 'accepted') {
          if (!sitter?.enabled || !sitter.offer) return 'NOT_ALLOWED';
          if (!hasRoom(booking, accepted, sitter.offer.maxPets)) return 'NO_ROOM';
        }
        if (status !== 'cancelled') return { status };
        const on = today();
        const { refundCents } = refundFor(booking, role, on);
        if (expectedRefundCents !== undefined && expectedRefundCents !== refundCents) {
          return 'REFUND_CHANGED';
        }
        return { status, cancellation: { by: role, on, refundCents } };
      },
    );
    if (typeof changed === 'string') return changed;
    this.notifier.notify(userId === changed.ownerId ? changed.sitterId : changed.ownerId, changed);
    return null;
  }

  private view(userId: string, record: BookingRecord) {
    const role = roleOf(userId, record);
    return { ...record, role, choices: choices(record, role, today()) };
  }
}

const roleOf = (userId: string, booking: Booking): Role =>
  booking.ownerId === userId ? 'owner' : 'sitter';

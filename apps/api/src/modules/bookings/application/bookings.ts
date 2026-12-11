import type { PetRepository } from '../../pets/application/pet-repository.port.js';
import type { SitterRepository } from '../../sitters/application/sitter-repository.port.js';
import {
  type Booking,
  choices,
  daysOf,
  hasRoom,
  type RequestProblem,
  type Role,
  requestProblem,
  type Status,
  type Stay,
} from '../domain/booking.js';
import { today } from '../domain/dates.js';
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
  | 'NOT_FOUND';

export class Bookings {
  constructor(
    private readonly repository: BookingRepository,
    private readonly sitters: SitterRepository,
    private readonly pets: PetRepository,
    private readonly notifier: BookingNotifier,
  ) {}

  async request(
    ownerId: string,
    { sitterId, petIds, message, ...stay }: BookingRequest,
  ): Promise<{ id: string } | BookingRefusal> {
    // Names are shown to the sitter, so there has to be a profile.
    if (!(await this.sitters.find(ownerId))) return 'PROFILE_REQUIRED';
    const sitter = await this.sitters.find(sitterId);
    // Only those who can be found can be booked.
    if (sitterId === ownerId || !sitter?.enabled || !sitter.offer || !sitter.photoKey) {
      return 'SITTER_NOT_FOUND';
    }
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
      totalCents: unitCents * daysOf(stay).length * pets.length,
    };
    const added = await this.repository.add(booking);
    if (added !== 'ADDED') return added;
    this.notifier.notify(sitterId, booking);
    return { id: booking.id };
  }

  async list(userId: string) {
    return (await this.repository.list(userId)).map((record) => this.view(userId, record));
  }

  async find(userId: string, id: string) {
    const record = await this.repository.find(userId, id);
    return record && this.view(userId, record);
  }

  async setStatus(userId: string, id: string, status: Status): Promise<BookingRefusal | null> {
    const found = await this.repository.find(userId, id);
    if (!found) return 'NOT_FOUND';
    const sitter = await this.sitters.find(found.sitterId);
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
        return { status };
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

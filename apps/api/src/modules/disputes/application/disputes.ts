import type { BookingRepository } from '../../bookings/application/booking-repository.port.js';
import type { Booking, Role } from '../../bookings/domain/booking.js';
import { today } from '../../bookings/domain/dates.js';
import type { PaymentRepository } from '../../payments/application/payment-repository.port.js';
import {
  type Dispute,
  mayRespond,
  type OpenRefusal,
  openProblem,
  type Reason,
  respondBy,
} from '../domain/dispute.js';
import type { DisputeNotifier } from './dispute-notifier.port.js';
import type { DisputeRepository } from './dispute-repository.port.js';

export type DisputeRefusal = 'NOT_FOUND' | OpenRefusal | 'CANNOT_RESPOND';

const roleOf = (userId: string, booking: Booking): Role =>
  booking.ownerId === userId ? 'owner' : 'sitter';

/** What went wrong in a booking, told by the two sides, for an administrator to decide. */
export class Disputes {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly payments: PaymentRepository,
    private readonly repository: DisputeRepository,
    private readonly notifier: DisputeNotifier,
  ) {}

  /** What this person sees of the dispute of a booking, and what they may do about it. */
  async state(userId: string, bookingId: string) {
    const booking = await this.bookings.find(userId, bookingId);
    if (!booking) return null;
    const dispute = await this.repository.find(bookingId);
    const role = roleOf(userId, booking);
    const payment = await this.payments.find(bookingId);
    return {
      role,
      dispute,
      canOpen: openProblem(booking, payment?.status ?? 'unpaid', dispute, today()) === null,
      canRespond: dispute !== null && mayRespond(dispute, role, new Date()),
    };
  }

  async open(
    userId: string,
    bookingId: string,
    said: { reason: Reason; description: string },
  ): Promise<DisputeRefusal | null> {
    const booking = await this.bookings.find(userId, bookingId);
    if (!booking) return 'NOT_FOUND';
    const existing = await this.repository.find(bookingId);
    const payment = await this.payments.find(bookingId);
    const problem = openProblem(booking, payment?.status ?? 'unpaid', existing, today());
    if (problem) return problem;
    const now = new Date();
    const dispute: Dispute = {
      bookingId,
      openedBy: roleOf(userId, booking),
      reason: said.reason,
      description: said.description.trim(),
      status: 'open',
      openedAt: now,
      respondBy: respondBy(now),
      response: null,
      respondedAt: null,
    };
    const opened = await this.repository.open(dispute);
    if (opened === 'ALREADY_OPEN') return 'ALREADY_OPEN';
    if (opened === 'NOT_HELD') return 'NOT_ALLOWED';
    this.notifier.opened(
      userId === booking.ownerId ? booking.sitterId : booking.ownerId,
      booking,
      dispute.respondBy,
    );
    return null;
  }

  async respond(
    userId: string,
    bookingId: string,
    description: string,
  ): Promise<DisputeRefusal | null> {
    const booking = await this.bookings.find(userId, bookingId);
    if (!booking) return 'NOT_FOUND';
    const dispute = await this.repository.find(bookingId);
    const now = new Date();
    if (!dispute || !mayRespond(dispute, roleOf(userId, booking), now)) return 'CANNOT_RESPOND';
    // The statement decides when two answers arrive together.
    if (!(await this.repository.respond(bookingId, description.trim(), now))) {
      return 'CANNOT_RESPOND';
    }
    this.notifier.responded(
      userId === booking.ownerId ? booking.sitterId : booking.ownerId,
      booking,
    );
    return null;
  }
}

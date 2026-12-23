import type { BookingRepository } from '../../bookings/application/booking-repository.port.js';
import type { Booking, Role } from '../../bookings/domain/booking.js';
import { today } from '../../bookings/domain/dates.js';
import {
  type PaymentGateway,
  PayoutNotReadyError,
} from '../../payments/application/payment-gateway.port.js';
import type { PaymentRepository } from '../../payments/application/payment-repository.port.js';
import { settleEach } from '../../payments/application/settle-each.js';
import { divide } from '../../payments/domain/payment.js';
import {
  type DecisionProblem,
  type Dispute,
  mayRequestReview,
  mayRespond,
  type OpenRefusal,
  type Outcome,
  openProblem,
  REVIEW_DAYS,
  type Reason,
  refundOf,
  respondBy,
  reviewUntil,
} from '../domain/dispute.js';
import { mayChangeEvidence } from '../domain/evidence.js';
import type { DisputeNotifier } from './dispute-notifier.port.js';
import type { DisputeRepository } from './dispute-repository.port.js';

export type DisputeRefusal = 'NOT_FOUND' | OpenRefusal | 'CANNOT_RESPOND';
export type DecideRefusal =
  | 'NOT_FOUND'
  | 'CONFLICT_OF_INTEREST'
  | 'ALREADY_DECIDED'
  | 'NOTHING_HELD'
  | 'PAYOUT_NOT_READY'
  | 'SAME_REVIEWER'
  | DecisionProblem;
export type ReviewRefusal = 'NOT_FOUND' | 'NOT_ALLOWED';

const roleOf = (userId: string, booking: Booking): Role =>
  booking.ownerId === userId ? 'owner' : 'sitter';

/** What went wrong in a booking, told by the two sides, for an administrator to decide. */
export class Disputes {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly payments: PaymentRepository,
    private readonly repository: DisputeRepository,
    private readonly notifier: DisputeNotifier,
    private readonly gateway: PaymentGateway,
  ) {}

  /** What this person sees of the dispute of a booking, and what they may do about it. */
  async state(userId: string, bookingId: string) {
    const booking = await this.bookings.find(userId, bookingId);
    if (!booking) return null;
    const dispute = await this.repository.find(bookingId);
    const role = roleOf(userId, booking);
    const payment = await this.payments.find(bookingId);
    const decisions = await this.repository.decisions(bookingId);
    const first = decisions.find((one) => one.round === 1);
    return {
      role,
      dispute,
      decision: decisions.at(-1) ?? null,
      /** Until when the first decision can be reviewed, and when it is applied if nobody asks. */
      reviewUntil: first ? reviewUntil(first.decidedAt) : null,
      canRequestReview: dispute !== null && mayRequestReview(dispute, first, role, new Date()),
      canOpen: openProblem(booking, payment?.status ?? 'unpaid', dispute, today()) === null,
      canRespond: dispute !== null && mayRespond(dispute, role, new Date()),
      canChangeEvidence: dispute !== null && mayChangeEvidence(dispute, role, new Date()),
      photos: dispute ? await this.repository.photos(bookingId) : [],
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

  /** The open disputes, for whoever decides them. */
  queue() {
    return this.repository.queue();
  }

  /** The whole file of one dispute, or null when there is none. */
  file(bookingId: string) {
    return this.repository.file(bookingId);
  }

  /**
   * An administrator decides who gets the money held for a disputed booking. The first decision is
   * written down with who made it and why, and applied after the time to ask for a review. If someone
   * asks, another administrator decides again, and that is final. Whoever took part in the booking
   * cannot decide it.
   */
  async decide(
    adminId: string,
    bookingId: string,
    said: { outcome: Outcome; refundCents?: number; reason: string },
  ): Promise<DecideRefusal | null> {
    const booking = await this.bookings.get(bookingId);
    const dispute = await this.repository.find(bookingId);
    if (!booking || !dispute) return 'NOT_FOUND';
    if (adminId === booking.ownerId || adminId === booking.sitterId) return 'CONFLICT_OF_INTEREST';
    if (dispute.status !== 'open' && dispute.status !== 'review') return 'ALREADY_DECIDED';
    const round = dispute.status === 'open' ? 1 : 2;
    if (round === 2) {
      const first = (await this.repository.decisions(bookingId)).find((one) => one.round === 1);
      if (first?.decidedBy === adminId) return 'SAME_REVIEWER';
    }
    const held = await this.payments.find(bookingId);
    if (held?.status !== 'held') return 'NOTHING_HELD';
    const reason = said.reason.trim();
    const refundCents = refundOf(said.outcome, held.amountCents, said.refundCents, reason);
    if (typeof refundCents === 'string') return refundCents;

    const money = divide(held.amountCents, refundCents);
    const decision = {
      bookingId,
      round,
      decidedBy: adminId,
      outcome: said.outcome,
      refundCents: money.refundCents,
      amountCents: held.amountCents,
      reason,
      decidedAt: new Date(),
    } as const;
    let done: 'DECIDED' | 'ALREADY_DECIDED' | 'NOT_HELD';
    if (round === 1) {
      done = await this.repository.decide(decision);
    } else {
      // The gateway is safe to repeat, so a failure after it is retried without paying twice.
      try {
        if (money.refundCents > 0) await this.gateway.refund(held.reference, money.refundCents);
        if (money.payoutCents > 0) await this.gateway.release(held.reference, money.payoutCents);
      } catch (error) {
        // The sitter has not set up where they are paid yet: nothing is decided until they do.
        if (error instanceof PayoutNotReadyError) return 'PAYOUT_NOT_READY';
        throw error;
      }
      done = await this.repository.review(decision, money);
    }
    if (done === 'ALREADY_DECIDED') return 'ALREADY_DECIDED';
    if (done === 'NOT_HELD') return 'NOTHING_HELD';
    for (const role of ['owner', 'sitter'] as const) {
      this.notifier.decided(role === 'owner' ? booking.ownerId : booking.sitterId, booking, {
        outcome: said.outcome,
        reason,
        role,
        refundCents: money.refundCents,
        payoutCents: money.payoutCents,
        round,
        reviewUntil: reviewUntil(decision.decidedAt),
      });
    }
    return null;
  }

  /** The side that lost asks for another person to look again, once, within the days there are. */
  async requestReview(userId: string, bookingId: string): Promise<ReviewRefusal | null> {
    const booking = await this.bookings.find(userId, bookingId);
    const dispute = await this.repository.find(bookingId);
    if (!booking || !dispute) return 'NOT_FOUND';
    const first = (await this.repository.decisions(bookingId)).find((one) => one.round === 1);
    const now = new Date();
    if (!mayRequestReview(dispute, first, roleOf(userId, booking), now)) return 'NOT_ALLOWED';
    const since = new Date(now.getTime() - REVIEW_DAYS * 24 * 60 * 60_000);
    // The database decides: two asking at once, or one asking as the time ends, ask once.
    if (!(await this.repository.requestReview(bookingId, since))) return 'NOT_ALLOWED';
    this.notifier.reviewRequested(
      booking.ownerId === userId ? booking.sitterId : booking.ownerId,
      booking,
    );
    return null;
  }

  /** Applies the first decisions that nobody asked to review once their time ended. */
  async settle(now = new Date()): Promise<number> {
    const before = new Date(now.getTime() - REVIEW_DAYS * 24 * 60 * 60_000);
    return settleEach(
      await this.repository.due(before),
      (decision) => decision.bookingId,
      async (decision) => {
        const held = await this.payments.find(decision.bookingId);
        if (held?.status !== 'held') return false;
        const money = divide(held.amountCents, decision.refundCents);
        try {
          if (money.refundCents > 0) await this.gateway.refund(held.reference, money.refundCents);
          if (money.payoutCents > 0) await this.gateway.release(held.reference, money.payoutCents);
        } catch (error) {
          // Held until the sitter sets up where they are paid; tried again at the next round.
          if (error instanceof PayoutNotReadyError) return false;
          throw error;
        }
        return this.repository.finish(decision.bookingId, money, now);
      },
    );
  }
}

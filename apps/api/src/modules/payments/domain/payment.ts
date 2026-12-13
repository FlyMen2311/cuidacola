import { type Booking, shownStatus } from '../../bookings/domain/booking.js';
import { addDays } from '../../bookings/domain/dates.js';

export const COMMISSION_PERCENT = 15;

/** `pending` while the owner pays on the gateway's page: no money is held yet. */
export type PaymentStatus = 'pending' | 'held' | 'released' | 'refunded' | 'partly_refunded';

export interface Payment {
  bookingId: string;
  status: PaymentStatus;
  amountCents: number;
  /** What went back to the owner once it was settled; zero while held. */
  refundCents: number;
  feeCents: number;
  payoutCents: number;
  /** What the gateway calls it: the checkout while pending, the charge once held. */
  reference: string;
}

/** The commission is rounded to the cent and the sitter gets the rest, so nothing is lost. */
export function split(totalCents: number) {
  const feeCents = Math.round((totalCents * COMMISSION_PERCENT) / 100);
  return { feeCents, payoutCents: totalCents - feeCents };
}

/** Only the accepted bookings that are still inside the time to pay, up to the first day of the stay. */
export const payable = (booking: Booking, now: string, at: Date = new Date()) =>
  shownStatus(booking, now, at) === 'awaiting_payment' && booking.from >= now;

/**
 * Days after the last day of the care during which either side may open a dispute (spec 010, FR-006).
 * The money is handed over only once they have passed, so that there is something left to decide about.
 */
export const CLAIM_DAYS = 2;

/** Held money is handed over once the care has taken place and the time to complain is over. */
export const due = (booking: Booking, now: string) =>
  booking.status === 'accepted' && now > addDays(booking.to, CLAIM_DAYS);

/** Held money goes back when the booking was cancelled. */
export const returnable = (booking: Booking) => booking.status === 'cancelled';

/**
 * How held money is divided when someone decides it: the owner gets back `refundCents` and the sitter is
 * paid the rest minus the commission, which is charged only on what stays with them. Nothing is lost.
 */
export function divide(amountCents: number, refundCents: number) {
  const refund = Math.max(0, Math.min(refundCents, amountCents));
  const status: PaymentStatus =
    refund === amountCents ? 'refunded' : refund === 0 ? 'released' : 'partly_refunded';
  return { status, refundCents: refund, ...split(amountCents - refund) };
}

/**
 * How a cancelled booking's money is divided: the owner gets back what the policy of the day of the
 * cancellation says. A cancellation recorded before there was a policy gave everything back.
 */
export function cancelledSplit(booking: Booking, amountCents: number) {
  return divide(amountCents, booking.cancellation?.refundCents ?? amountCents);
}

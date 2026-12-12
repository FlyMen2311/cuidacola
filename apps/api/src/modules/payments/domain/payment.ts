import { type Booking, shownStatus } from '../../bookings/domain/booking.js';

export const COMMISSION_PERCENT = 15;

export type PaymentStatus = 'held' | 'released' | 'refunded' | 'partly_refunded';

export interface Payment {
  bookingId: string;
  status: PaymentStatus;
  amountCents: number;
  /** What went back to the owner once it was settled; zero while held. */
  refundCents: number;
  feeCents: number;
  payoutCents: number;
  /** What the gateway calls it. */
  reference: string;
}

/** The commission is rounded to the cent and the sitter gets the rest, so nothing is lost. */
export function split(totalCents: number) {
  const feeCents = Math.round((totalCents * COMMISSION_PERCENT) / 100);
  return { feeCents, payoutCents: totalCents - feeCents };
}

/** Only the accepted bookings that have not started. */
export const payable = (booking: Booking, now: string) =>
  booking.status === 'accepted' && booking.from > now;

/** Held money is handed over once the care has taken place. */
export const due = (booking: Booking, now: string) => shownStatus(booking, now) === 'completed';

/** Held money goes back when the booking was cancelled. */
export const returnable = (booking: Booking) => booking.status === 'cancelled';

/**
 * How a cancelled booking's money is divided: the owner gets back what the policy of the day of the
 * cancellation says, and the sitter is paid the rest minus the commission. A cancellation recorded
 * before there was a policy gave everything back.
 */
export function cancelledSplit(booking: Booking, amountCents: number) {
  const refundCents = Math.min(booking.cancellation?.refundCents ?? amountCents, amountCents);
  const status: PaymentStatus =
    refundCents === amountCents ? 'refunded' : refundCents === 0 ? 'released' : 'partly_refunded';
  return { status, refundCents, ...split(amountCents - refundCents) };
}

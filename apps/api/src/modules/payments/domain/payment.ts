import { type Booking, shownStatus } from '../../bookings/domain/booking.js';

export const COMMISSION_PERCENT = 15;

export type PaymentStatus = 'held' | 'released' | 'refunded';

export interface Payment {
  bookingId: string;
  status: PaymentStatus;
  amountCents: number;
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

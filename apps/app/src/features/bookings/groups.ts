import type { BookingResponse as Booking } from '@cuidacola/api-client';

/** What a booking waits for from whoever is looking, the most pressing first (spec 020, D6 and D7). */
export function myTurn(booking: Booking): 'dispute' | 'pay' | 'answer' | null {
  if (booking.disputeToAnswer) return 'dispute';
  if (booking.status === 'awaiting_payment' && booking.role === 'owner') return 'pay';
  if (booking.choices.includes('accepted')) return 'answer';
  return null;
}

const alive: Booking['status'][] = ['requested', 'awaiting_payment', 'accepted'];

/** My bookings as they are read: what waits for me, what is ahead and what is over. No empty groups. */
export function grouped(all: Booking[]) {
  const others = all.filter((one) => !myTurn(one));
  return [
    { key: 'mine' as const, bookings: all.filter(myTurn) },
    // The API gives them by date: the soonest first here, and the most recent first in what is over.
    { key: 'ahead' as const, bookings: others.filter((one) => alive.includes(one.status)) },
    {
      key: 'over' as const,
      bookings: others.filter((one) => !alive.includes(one.status)).reverse(),
    },
  ].filter((group) => group.bookings.length > 0);
}

/** The number on «Reservas»: what waits for me and the messages not read. */
export const pending = (all: Booking[]) =>
  all.reduce((sum, one) => sum + one.unread + (myTurn(one) ? 1 : 0), 0);

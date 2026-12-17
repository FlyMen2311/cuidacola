import type { BookingResponse as Booking } from '@cuidacola/api-client';

import { addDays } from './calendar';
import { myTurn } from './groups';

/** The server closes the conversation of a finished care after this long; reading it is always possible. */
const CHAT_DAYS = 14;

const canWrite = (booking: Booking, today: string) =>
  ['requested', 'awaiting_payment', 'accepted'].includes(booking.status) ||
  (booking.status === 'completed' && today <= addDays(booking.to, CHAT_DAYS));

function says(booking: Booking, disputed: boolean, canReview: boolean) {
  const owner = booking.role === 'owner';
  switch (booking.status) {
    case 'requested':
      return 'wait';
    case 'awaiting_payment':
      return 'waitPayment';
    case 'accepted':
      return 'confirmed';
    case 'completed':
      return disputed ? 'disputed' : canReview ? 'review' : 'done';
    case 'declined':
      return owner ? 'declinedByThem' : 'declinedByMe';
    case 'cancelled':
      if (!booking.cancelledBy) return 'cancelled';
      return booking.cancelledBy === 'owner' ? 'cancelledByOwner' : 'cancelledBySitter';
    case 'expired':
      return 'expired';
  }
}

/**
 * The state of a booking in one sentence and the one thing to do about it, the most pressing first: answer
 * the dispute, pay, answer the request, review and write (spec 020, D7).
 */
export function nextStep(
  booking: Booking,
  {
    canReview,
    disputed,
    today,
  }: {
    canReview: boolean;
    /** There is a dispute and it is not settled. */
    disputed: boolean;
    today: string;
  },
) {
  const mine = myTurn(booking);
  if (mine) return { says: mine, action: mine };
  return {
    says: says(booking, disputed, canReview),
    action: canReview ? ('review' as const) : canWrite(booking, today) ? ('write' as const) : null,
  };
}

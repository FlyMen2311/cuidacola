import {
  answerBooking,
  type BookingResponse,
  booking,
  bookingCancellation,
  listBookings,
  type RequestBookingData,
  requestBooking,
  substitutes,
} from '@cuidacola/api-client';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

// Configures the client before any call goes out.
import '../profile/api';
import { pending } from './groups';

export type Booking = BookingResponse;

/** The translation key of why the server said no. */
const reasons: Record<string, string> = {
  DATES: 'bookingDates',
  SERVICE_NOT_OFFERED: 'bookingService',
  DAY_NOT_AVAILABLE: 'bookingDays',
  PET_NOT_ACCEPTED: 'bookingPet',
  TOO_MANY_PETS: 'bookingTooMany',
  DUPLICATE_REQUEST: 'bookingDuplicate',
  TOO_MANY_PENDING: 'bookingPending',
  NO_ROOM: 'bookingNoRoom',
  NOT_ALLOWED: 'bookingChanged',
  REFUND_CHANGED: 'refundChanged',
  PAYOUTS_REQUIRED: 'payoutsRequired',
  SITTER_NOT_FOUND: 'bookingSitterGone',
};

type Outcome<T> = { data: T } | { failure: string };

async function send<T>(
  call: () => Promise<{ data?: T; error?: unknown; response?: Response }>,
): Promise<Outcome<T>> {
  try {
    const { data, error, response } = await call();
    if (response?.ok) return { data: data as T };
    if (!response) return { failure: 'offline' };
    const detail = (error as { detail?: string } | undefined)?.detail;
    return { failure: (detail && reasons[detail]) || 'unknown' };
  } catch {
    return { failure: 'offline' };
  }
}

export const askFor = (body: RequestBookingData['body']) => send(() => requestBooking({ body }));

/** `expectedRefundCents` is what was shown when asking to confirm a cancellation of money already paid. */
export const answer = (
  id: string,
  status: 'accepted' | 'declined' | 'cancelled',
  expectedRefundCents?: number,
) => send(() => answerBooking({ path: { id }, body: { status, expectedRefundCents } }));

/** What cancelling would do to the money, as of today. */
export const readCancellation = (id: string) => send(() => bookingCancellation({ path: { id } }));

/** Read again every time the screen comes back into view. */
function useFresh<T>(read: () => Promise<Outcome<T>>) {
  const [state, setState] = useState<Outcome<T> | null>(null);
  const reload = useCallback(async () => {
    const next = await read();
    // A reload that fails keeps what was already on screen.
    setState((shown) => ('failure' in next && shown && 'data' in shown ? shown : next));
  }, [read]);
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );
  return { state, reload, setState };
}

const readAll = () => send(() => listBookings());
type Bookings = Awaited<ReturnType<typeof readAll>>;

/** The lists and the number on «Reservas» that are on screen: what one reads, all show. */
const lists = new Set<(read: Bookings) => void>();
async function readForAll() {
  const read = await readAll();
  if ('data' in read) for (const show of lists) show(read);
  return read;
}
/** Something about a booking changed: what is on screen is read again, once. */
export const bookingsChanged = () => {
  if (lists.size > 0) readForAll();
};

export function useBookings() {
  const { state, reload, setState } = useFresh(readForAll);
  useEffect(() => {
    lists.add(setState);
    return () => {
      lists.delete(setState);
    };
  }, [setState]);
  return { state, reload };
}

/** `reload` is for after doing something with the booking: the lists beside it change too. */
export function useBooking(id: string) {
  const { state, reload } = useFresh(
    useCallback(() => send(() => booking({ path: { id } })), [id]),
  );
  const reloadAll = useCallback(async () => {
    bookingsChanged();
    await reload();
  }, [reload]);
  return { state, reload: reloadAll };
}

/** The number on «Reservas». Only for someone signed in: it would be a 401 for a visitor. */
export function usePending() {
  const { state } = useBookings();
  return state && 'data' in state ? pending(state.data.bookings) : 0;
}

/** Who can cover the stay of a booking its sitter cancelled (spec 016). */
export const readSubstitutes = (id: string) => send(() => substitutes({ path: { id } }));

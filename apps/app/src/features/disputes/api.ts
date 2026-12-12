import {
  type BookingDisputeResponse,
  bookingDispute,
  openDispute,
  requestReview,
  respondToDispute,
} from '@cuidacola/api-client';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

// Configures the client before any call goes out.
import '../profile/api';

export type DisputeState = BookingDisputeResponse;
export const REASONS = [
  'no_show',
  'not_as_described',
  'animal_harm',
  'property_damage',
  'other',
] as const;
export type Reason = (typeof REASONS)[number];

/** The translation key of why it failed, or null when it went through. */
async function attempt(call: () => Promise<{ response?: Response; error?: unknown }>) {
  try {
    const { response, error } = await call();
    if (!response) return 'offline';
    if (response.ok) return null;
    const detail = (error as { detail?: string } | undefined)?.detail;
    if (response.status === 422) return 'disputeTooShort';
    if (detail === 'ALREADY_OPEN') return 'disputeAlreadyOpen';
    if (detail === 'CANNOT_RESPOND') return 'disputeClosed';
    return response.status === 409 ? 'disputeNotAllowed' : 'unknown';
  } catch {
    return 'offline';
  }
}

export const sendDispute = (id: string, reason: Reason, description: string) =>
  attempt(() => openDispute({ path: { id }, body: { reason, description } }));

export async function askReview(id: string) {
  const failed = await attempt(() => requestReview({ path: { id } }));
  return failed === 'disputeNotAllowed' ? 'reviewNotAllowed' : failed;
}

export const sendResponse = (id: string, description: string) =>
  attempt(() => respondToDispute({ path: { id }, body: { description } }));

/** What there is to do about a dispute of a booking, read again each time the screen comes into view. */
export function useDispute(id: string) {
  const [state, setState] = useState<DisputeState | null>(null);
  const reload = useCallback(async () => {
    try {
      const { data } = await bookingDispute({ path: { id } });
      if (data) setState(data);
    } catch {
      // A failed reload keeps what is on screen.
    }
  }, [id]);
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );
  return { state, reload };
}

/** A moment in Madrid time, as the rest of the product speaks. */
const madridMoment = new Intl.DateTimeFormat('es-ES', {
  timeZone: 'Europe/Madrid',
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
});
export const moment = (iso: string) => madridMoment.format(new Date(iso));

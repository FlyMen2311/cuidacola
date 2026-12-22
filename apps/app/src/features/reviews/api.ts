import {
  type BookingReviewResponse,
  bookingReview,
  replyToReview,
  type SitterReviewsResponse,
  sitterReviews,
  writeReview,
} from '@cuidacola/api-client';
import { useCallback } from 'react';

import { useRead } from '../../hooks/use-read';
// Configures the client before any call goes out.
import '../profile/api';

export type BookingReview = BookingReviewResponse;
export type SitterReviews = SitterReviewsResponse;

export async function sendReview(id: string, rating: number, comment: string | null) {
  try {
    const { response } = await writeReview({ path: { id }, body: { rating, comment } });
    if (!response) return 'offline';
    return response.ok ? null : response.status === 409 ? 'reviewClosed' : 'unknown';
  } catch {
    return 'offline';
  }
}

/** Answers the review written about you. `direction` is the one of that review. */
export async function sendReply(
  id: string,
  direction: 'owner_to_sitter' | 'sitter_to_owner',
  body: string,
) {
  try {
    const { response } = await replyToReview({ path: { id, direction }, body: { body } });
    if (!response) return 'offline';
    return response.ok ? null : response.status === 409 ? 'replyClosed' : 'unknown';
  } catch {
    return 'offline';
  }
}

/** The review state of a booking, read again every time the screen comes back into view. */
export function useBookingReview(id: string) {
  return useRead<BookingReview>(useCallback(() => bookingReview({ path: { id } }), [id]));
}

/** The first page of what clients say about a sitter; nothing while there is no id yet. */
export function useSitterReviews(id: string) {
  const call = useCallback(() => sitterReviews({ path: { id } }), [id]);
  return useRead<SitterReviews>(id ? call : null);
}

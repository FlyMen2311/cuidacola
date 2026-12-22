import {
  type BookingReviewResponse,
  bookingReview,
  replyToReview,
  type SitterReviewsResponse,
  sitterReviews,
  writeReview,
} from '@cuidacola/api-client';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { request } from '../profile/api';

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
  const [state, setState] = useState<BookingReview | null>(null);
  const reload = useCallback(async () => {
    try {
      const { data } = await bookingReview({ path: { id } });
      // A failed reload keeps what is on screen; the booking itself shows the connection error.
      if (data) setState(data);
    } catch {
      // Same.
    }
  }, [id]);
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );
  return { state, reload };
}

/** The first page of what clients say about a sitter; nothing while there is no id yet. */
export function useSitterReviews(id: string) {
  const [state, setState] = useState<SitterReviews | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const reload = useCallback(async () => {
    if (!id) return;
    const result = await request(() => sitterReviews({ path: { id } }));
    if ('data' in result) setState(result.data);
    setFailure('failure' in result ? result.failure : null);
  }, [id]);
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );
  // What was read before is still good: it only failed when there is nothing to show.
  return { state, failure: state ? null : failure, reload };
}

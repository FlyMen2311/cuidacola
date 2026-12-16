import {
  type BookingReviewResponse,
  bookingReview,
  replyToReview,
  reportReply,
  type SitterReviewsResponse,
  sitterReviews,
  writeReview,
} from '@cuidacola/api-client';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

// Configures the client before any call goes out.
import '../profile/api';
import type { ReplyReason, ReplyReport } from './reply-report';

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

/** Reports an answer to a review; `contact` is for who has no account. */
export async function sendReplyReport(
  id: string,
  { reason, details, contact }: ReplyReport & { reason: ReplyReason },
) {
  try {
    const { response } = await reportReply({
      path: { id },
      body: {
        reason,
        details: details.trim() || null,
        ...(contact && { name: contact.name.trim(), email: contact.email.trim() }),
      },
    });
    if (!response) return 'offline';
    if (response.ok) return null;
    if (response.status === 404) return 'replyGone';
    if (response.status === 409) return 'alreadyReported';
    if (response.status === 429) return 'tooMany';
    // Everything else was checked before sending, so what is missing is who reports.
    return response.status === 422 && !contact ? 'reportContact' : 'unknown';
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

/** The first page of what clients say about a sitter. */
export function useSitterReviews(id: string) {
  const [state, setState] = useState<SitterReviews | null>(null);
  useFocusEffect(
    useCallback(() => {
      sitterReviews({ path: { id } })
        .then(({ data }) => data && setState(data))
        .catch(() => undefined);
    }, [id]),
  );
  return state;
}

import { reportProfile, reportReply, reportReview } from '@cuidacola/api-client';

// Configures the client before any call goes out.
import '../profile/api';
import type { ProfileReason, ReplyReason, ReviewReason, TextReport } from './text-report';

/** Reports an answer to a review; `contact` is for who has no account. */
export const sendReplyReport = (id: string, report: Complete<ReplyReason>) =>
  sendReport(report, 'replyGone', (body) => reportReply({ path: { id }, body }));

/** Reports a review, like `sendReplyReport`. */
export const sendReviewReport = (id: string, report: Complete<ReviewReason>) =>
  sendReport(report, 'reviewGone', (body) => reportReview({ path: { id }, body }));

/** Reports the public profile of a sitter, like `sendReplyReport`. */
export const sendProfileReport = (id: string, report: Complete<ProfileReason>) =>
  sendReport(report, 'profileGone', (body) => reportProfile({ path: { id }, body }));

type Complete<Reason extends string> = TextReport<Reason> & { reason: Reason };

async function sendReport<Reason extends string>(
  { reason, details, contact }: Complete<Reason>,
  gone: string,
  send: (body: {
    reason: Reason;
    details: string | null;
    name?: string;
    email?: string;
  }) => Promise<{ response?: Response; error?: unknown }>,
) {
  try {
    const { response, error } = await send({
      reason,
      details: details.trim() || null,
      ...(contact && { name: contact.name.trim(), email: contact.email.trim() }),
    });
    if (!response) return 'offline';
    if (response.ok) return null;
    if (response.status === 404) return gone;
    if (response.status === 409) {
      const { detail } = (error ?? {}) as { detail?: string };
      if (detail === 'OWN_REVIEW') return 'ownReview';
      return detail === 'OWN_PROFILE' ? 'ownProfile' : 'alreadyReported';
    }
    if (response.status === 429) return 'tooMany';
    // Everything else was checked before sending, so what is missing is who reports.
    return response.status === 422 && !contact ? 'reportContact' : 'unknown';
  } catch {
    return 'offline';
  }
}

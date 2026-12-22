import {
  type AdminAppealResponse,
  type AdminAppealsResponse,
  type AdminDisputeResponse,
  type AdminDisputesResponse,
  type AdminProfilesResponse,
  type AdminReplyResponse,
  type AdminReportResponse,
  type AdminReportsResponse,
  type AdminReviewResponse,
  adminAppeal,
  adminAppeals,
  adminDispute,
  adminDisputes,
  adminProfile,
  adminProfiles,
  adminReplies,
  adminReply,
  adminReport,
  adminReports,
  adminReview,
  adminReviews,
  adminSession,
  type DecideDisputeData,
  type DecideProfileData,
  type DecideReportData,
  type DecideReviewData,
  decideAppeal,
  decideDispute,
  decideProfile,
  decideReply,
  decideReport,
  decideReview,
  liftSuspension,
} from '@cuidacola/api-client';
import { useCallback, useEffect, useState } from 'react';

// Configures the client before any call goes out.
import '../profile/api';
import type { ProfileFile } from './profile-decision';
import { mergeQueues, type TextQueue } from './text-queue';

/**
 * Where the person stands with the panel. A 404 is "not an administrator" (the server does not say
 * more), and a 403 is "sign in again": the panel needs a session of the last few minutes.
 */
export type Access = 'loading' | 'allowed' | 'notAdmin' | 'signInAgain' | 'offline';

export function useAdminAccess() {
  const [access, setAccess] = useState<Access>('loading');
  const reload = useCallback(async () => {
    try {
      const { response } = await adminSession();
      if (!response) return setAccess('offline');
      if (response.ok) return setAccess('allowed');
      setAccess(
        response.status === 403 ? 'signInAgain' : response.status >= 500 ? 'offline' : 'notAdmin',
      );
    } catch {
      setAccess('offline');
    }
  }, []);
  useEffect(() => {
    reload();
  }, [reload]);
  return { access, reload };
}

export type QueuedDispute = AdminDisputesResponse['disputes'][number];
export type DisputeFile = AdminDisputeResponse;
export type Decision = DecideDisputeData['body'];

type Loaded<T> = { data: T } | { failure: string } | null;

/** The open disputes, read again each time the panel comes into view and after each decision. */
export function useQueue() {
  const [state, setState] = useState<Loaded<QueuedDispute[]>>(null);
  const reload = useCallback(async () => {
    try {
      const { data, response } = await adminDisputes();
      if (response?.ok && data) return setState({ data: data.disputes });
      setState({ failure: response?.status === 403 ? 'signInAgain' : 'offline' });
    } catch {
      setState({ failure: 'offline' });
    }
  }, []);
  useEffect(() => {
    reload();
  }, [reload]);
  return { state, reload };
}

/** Everything needed to decide one dispute. */
export function useFile(id: string) {
  const [state, setState] = useState<Loaded<DisputeFile>>(null);
  const reload = useCallback(async () => {
    try {
      const { data, response } = await adminDispute({ path: { id } });
      if (response?.ok && data) return setState({ data });
      setState({ failure: response?.status === 404 ? 'disputeGone' : 'offline' });
    } catch {
      setState({ failure: 'offline' });
    }
  }, [id]);
  useEffect(() => {
    reload();
  }, [reload]);
  return { state, reload };
}

/** The translation key of why a decision was refused, or null when it went through. */
export async function decide(id: string, body: Decision) {
  try {
    const { response, error } = await decideDispute({ path: { id }, body });
    if (!response) return 'offline';
    if (response.ok) return null;
    const detail = (error as { detail?: string } | undefined)?.detail;
    if (response.status === 403) return 'signInAgain';
    if (response.status === 422)
      return detail === 'BAD_AMOUNT' ? 'decisionAmount' : 'decisionReason';
    if (detail === 'ALREADY_DECIDED') return 'decisionAlready';
    if (detail === 'CONFLICT_OF_INTEREST') return 'decisionInterest';
    if (detail === 'NOTHING_HELD') return 'decisionNothingHeld';
    return 'unknown';
  } catch {
    return 'offline';
  }
}

export type QueuedReport = AdminReportsResponse['reports'][number];
export type ReportFile = AdminReportResponse;
export type Sanction = DecideReportData['body'];

/** The open reports, with whoever several people have reported first. */
export function useReportQueue() {
  const [state, setState] = useState<Loaded<QueuedReport[]>>(null);
  const reload = useCallback(async () => {
    try {
      const { data, response } = await adminReports();
      if (response?.ok && data) return setState({ data: data.reports });
      setState({ failure: response?.status === 403 ? 'signInAgain' : 'offline' });
    } catch {
      setState({ failure: 'offline' });
    }
  }, []);
  useEffect(() => {
    reload();
  }, [reload]);
  return { state, reload };
}

export function useReportFile(id: string) {
  const [state, setState] = useState<Loaded<ReportFile>>(null);
  const reload = useCallback(async () => {
    try {
      const { data, response } = await adminReport({ path: { id } });
      if (response?.ok && data) return setState({ data });
      setState({ failure: response?.status === 404 ? 'reportGone' : 'offline' });
    } catch {
      setState({ failure: 'offline' });
    }
  }, [id]);
  useEffect(() => {
    reload();
  }, [reload]);
  return { state, reload };
}

/** The translation key of why a decision was refused, or null when it went through. */
export async function decideAboutReport(id: string, body: Sanction) {
  try {
    const { response, error } = await decideReport({ path: { id }, body });
    if (!response) return 'offline';
    if (response.ok) return null;
    const detail = (error as { detail?: string } | undefined)?.detail;
    if (response.status === 403) return 'signInAgain';
    if (response.status === 422) return detail === 'BAD_DATE' ? 'sanctionDate' : 'decisionReason';
    if (detail === 'ALREADY_DECIDED') return 'decisionAlready';
    return 'unknown';
  } catch {
    return 'offline';
  }
}

export async function lift(suspensionId: string, reason: string) {
  try {
    const { response } = await liftSuspension({ path: { id: suspensionId }, body: { reason } });
    if (!response) return 'offline';
    // Not found: somebody else has just lifted it, and the page only has to show it.
    if (response.ok || response.status === 404) return null;
    if (response.status === 422) return 'decisionReason';
    return response.status === 403 ? 'signInAgain' : 'unknown';
  } catch {
    return 'offline';
  }
}

export type QueuedAppeal = AdminAppealsResponse['appeals'][number];
export type AppealFile = AdminAppealResponse;

export function useAppealQueue() {
  const [state, setState] = useState<Loaded<QueuedAppeal[]>>(null);
  const reload = useCallback(async () => {
    try {
      const { data, response } = await adminAppeals();
      if (response?.ok && data) return setState({ data: data.appeals });
      setState({ failure: response?.status === 403 ? 'signInAgain' : 'offline' });
    } catch {
      setState({ failure: 'offline' });
    }
  }, []);
  useEffect(() => {
    reload();
  }, [reload]);
  return { state, reload };
}

export function useAppealFile(id: string) {
  const [state, setState] = useState<Loaded<AppealFile>>(null);
  const reload = useCallback(async () => {
    try {
      const { data, response } = await adminAppeal({ path: { id } });
      if (response?.ok && data) return setState({ data });
      setState({ failure: response?.status === 404 ? 'reportGone' : 'offline' });
    } catch {
      setState({ failure: 'offline' });
    }
  }, [id]);
  useEffect(() => {
    reload();
  }, [reload]);
  return { state, reload };
}

/** The translation key of why a decision was refused, or null when it went through. */
export async function decideAboutAppeal(id: string, outcome: 'upheld' | 'lifted', reason: string) {
  try {
    const { response, error } = await decideAppeal({ path: { id }, body: { outcome, reason } });
    if (!response) return 'offline';
    if (response.ok) return null;
    const detail = (error as { detail?: string } | undefined)?.detail;
    if (response.status === 403) return 'signInAgain';
    if (response.status === 422) return 'decisionReason';
    if (detail === 'CONFLICT_OF_INTEREST') return 'decisionInterest';
    if (detail === 'ALREADY_DECIDED') return 'decisionAlready';
    return 'unknown';
  } catch {
    return 'offline';
  }
}

export type ReplyFile = AdminReplyResponse;
export type ReplyOutcome = ReplyFile['decisions'][number]['outcome'];

/** The reported answers and reviews that wait for a decision, and those hidden or withdrawn now. */
export function useTextQueue() {
  const [state, setState] = useState<Loaded<TextQueue>>(null);
  const reload = useCallback(async () => {
    try {
      const [replies, reviews] = await Promise.all([adminReplies(), adminReviews()]);
      // Half a queue would look like a whole one, so it takes both.
      if (replies.data && reviews.data) {
        return setState({ data: mergeQueues(replies.data, reviews.data) });
      }
      const signIn = [replies, reviews].some((one) => one.response?.status === 403);
      setState({ failure: signIn ? 'signInAgain' : 'offline' });
    } catch {
      setState({ failure: 'offline' });
    }
  }, []);
  useEffect(() => {
    reload();
  }, [reload]);
  return { state, reload };
}

export function useReplyFile(id: string) {
  const [state, setState] = useState<Loaded<ReplyFile>>(null);
  const reload = useCallback(async () => {
    try {
      const { data, response } = await adminReply({ path: { replyId: id } });
      if (response?.ok && data) return setState({ data });
      setState({
        failure:
          response?.status === 404
            ? 'replyDeleted'
            : response?.status === 403
              ? 'signInAgain'
              : 'offline',
      });
    } catch {
      setState({ failure: 'offline' });
    }
  }, [id]);
  useEffect(() => {
    reload();
  }, [reload]);
  return { state, reload };
}

/** The translation key of why a decision was refused, or null when it went through. */
export async function decideAboutReply(id: string, outcome: ReplyOutcome, reason: string) {
  try {
    const { response, error } = await decideReply({ path: { id }, body: { outcome, reason } });
    if (!response) return 'offline';
    if (response.ok) return null;
    const detail = (error as { detail?: string } | undefined)?.detail;
    if (detail === 'CONFLICT_OF_INTEREST') return 'replyConflict';
    if (response.status === 403) return 'signInAgain';
    if (response.status === 404) return 'replyDeleted';
    if (response.status === 409) return 'replyDecided';
    if (response.status === 422) return 'decisionReason';
    return 'unknown';
  } catch {
    return 'offline';
  }
}

export type ReviewFile = AdminReviewResponse;
export type ReviewOutcome = ReviewFile['options'][number];
export type WithdrawalCause = NonNullable<DecideReviewData['body']['cause']>;

export function useReviewFile(id: string) {
  const [state, setState] = useState<Loaded<ReviewFile>>(null);
  const reload = useCallback(async () => {
    try {
      const { data, response } = await adminReview({ path: { reviewId: id } });
      if (response?.ok && data) return setState({ data });
      setState({
        failure:
          response?.status === 404
            ? 'reviewDeleted'
            : response?.status === 403
              ? 'signInAgain'
              : 'offline',
      });
    } catch {
      setState({ failure: 'offline' });
    }
  }, [id]);
  useEffect(() => {
    reload();
  }, [reload]);
  return { state, reload };
}

/** The translation key of why a decision was refused, or null when it went through. */
export async function decideAboutReview(
  id: string,
  outcome: ReviewOutcome,
  reason: string,
  cause: WithdrawalCause | null,
) {
  try {
    const { response, error } = await decideReview({
      path: { id },
      body: { outcome, reason, ...(cause && { cause }) },
    });
    if (!response) return 'offline';
    if (response.ok) return null;
    const detail = (error as { detail?: string } | undefined)?.detail;
    if (detail === 'CONFLICT_OF_INTEREST') return 'replyConflict';
    if (response.status === 403) return 'signInAgain';
    if (response.status === 404) return 'reviewDeleted';
    if (response.status === 409) return 'reviewDecided';
    if (response.status === 422)
      return detail === 'CAUSE_REQUIRED' ? 'reviewCause' : 'decisionReason';
    return 'unknown';
  } catch {
    return 'offline';
  }
}

export type QueuedProfile = AdminProfilesResponse['open'][number];
export type MeasuredProfile = AdminProfilesResponse['measured'][number];

/** The reported profiles that wait for a decision, and those with a measure, corrected or not. */
export function useProfileQueue() {
  const [state, setState] = useState<Loaded<AdminProfilesResponse>>(null);
  const reload = useCallback(async () => {
    try {
      const { data, response } = await adminProfiles();
      if (data) return setState({ data });
      setState({ failure: response?.status === 403 ? 'signInAgain' : 'offline' });
    } catch {
      setState({ failure: 'offline' });
    }
  }, []);
  useEffect(() => {
    reload();
  }, [reload]);
  return { state, reload };
}

export function useProfileFile(id: string) {
  const [state, setState] = useState<Loaded<ProfileFile>>(null);
  const reload = useCallback(async () => {
    try {
      const { data, response } = await adminProfile({ path: { sitterId: id } });
      if (response?.ok && data) return setState({ data });
      setState({
        failure:
          response?.status === 404
            ? 'profileDeleted'
            : response?.status === 403
              ? 'signInAgain'
              : 'offline',
      });
    } catch {
      setState({ failure: 'offline' });
    }
  }, [id]);
  useEffect(() => {
    reload();
  }, [reload]);
  return { state, reload };
}

/** The translation key of why a decision was refused, or null when it went through. */
export async function decideAboutProfile(id: string, body: DecideProfileData['body']) {
  try {
    const { response, error } = await decideProfile({ path: { id }, body });
    if (!response) return 'offline';
    if (response.ok) return null;
    const detail = (error as { detail?: string } | undefined)?.detail;
    if (detail === 'CONFLICT_OF_INTEREST') return 'replyConflict';
    if (detail === 'PROFILE_CHANGED') return 'profileChanged';
    if (response.status === 403) return 'signInAgain';
    if (response.status === 404) return 'profileDeleted';
    if (response.status === 409) return 'profileDecided';
    if (detail === 'REASON_TOO_SHORT') return 'decisionReason';
    return 'unknown';
  } catch {
    return 'offline';
  }
}

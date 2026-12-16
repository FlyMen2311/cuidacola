import {
  type AdminAppealResponse,
  type AdminAppealsResponse,
  type AdminDisputeResponse,
  type AdminDisputesResponse,
  type AdminRepliesResponse,
  type AdminReplyResponse,
  type AdminReportResponse,
  type AdminReportsResponse,
  adminAppeal,
  adminAppeals,
  adminDispute,
  adminDisputes,
  adminReplies,
  adminReply,
  adminReport,
  adminReports,
  adminSession,
  type DecideDisputeData,
  type DecideReportData,
  decideAppeal,
  decideDispute,
  decideReply,
  decideReport,
  liftSuspension,
} from '@cuidacola/api-client';
import { useCallback, useEffect, useState } from 'react';

// Configures the client before any call goes out.
import '../profile/api';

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

export async function lift(suspensionId: string) {
  try {
    const { response } = await liftSuspension({ path: { id: suspensionId } });
    if (!response) return 'offline';
    return response.ok ? null : response.status === 403 ? 'signInAgain' : 'unknown';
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

/** The reported answers that wait for a decision, and the ones hidden now. */
export function useReplyQueue() {
  const [state, setState] = useState<Loaded<AdminRepliesResponse>>(null);
  const reload = useCallback(async () => {
    try {
      const { data, response } = await adminReplies();
      if (response?.ok && data) return setState({ data });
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

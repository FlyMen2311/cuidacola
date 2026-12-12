import {
  type AdminDisputeResponse,
  type AdminDisputesResponse,
  adminDispute,
  adminDisputes,
  adminSession,
  type DecideDisputeData,
  decideDispute,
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

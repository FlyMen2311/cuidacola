import {
  client,
  deleteAccount,
  exportData,
  type MeResponse,
  me,
  type SaveProfileData,
  saveProfile,
  setSitter,
} from '@cuidacola/api-client';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Platform } from 'react-native';
import { useLatest } from '../../hooks/use-latest';

import { sessionCookie } from '../auth/client';

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

client.setConfig({
  baseUrl: API_URL,
  credentials: Platform.OS === 'web' ? 'include' : 'omit',
});
client.interceptors.request.use(async (request) => {
  const cookie = Platform.OS === 'web' ? undefined : await sessionCookie();
  if (cookie) request.headers.set('cookie', cookie);
  return request;
});

export type Me = MeResponse;
export type ProfileInput = SaveProfileData['body'];

/** The translation key of what went wrong, or the data. */
type Result<T> =
  | { data: T }
  /** `detail` is the reason that the API gives, such as UNKNOWN_POSTAL_CODE. */
  | { failure: 'offline' | 'unknown'; status?: number; detail?: string };

export async function request<T>(
  call: () => Promise<{ data?: T; error?: unknown; response?: Response }>,
): Promise<Result<T>> {
  try {
    const { data, error, response } = await call();
    if (data !== undefined) return { data };
    if (!response) return { failure: 'offline' };
    const detail = (error as { detail?: string } | undefined)?.detail;
    return { failure: 'unknown', status: response.status, detail };
  } catch {
    return { failure: 'offline' };
  }
}

export const updateProfile = (body: ProfileInput) => request(() => saveProfile({ body }));
export const updateSitter = (enabled: boolean) => request(() => setSitter({ body: { enabled } }));

export const fetchMyData = () => request(() => exportData());

/** Succeeds with no content, so it cannot go through `request`. */
export async function eraseAccount(): Promise<
  'done' | 'offline' | 'moneyHeld' | 'openBooking' | 'unknown'
> {
  try {
    const { response, error } = await deleteAccount();
    if (!response) return 'offline';
    if (response.ok) return 'done';
    if (response.status !== 409) return 'unknown';
    // Money of one of their bookings is still held, or somebody is waiting on a request or a booking
    // that is still to happen: either has to be settled first.
    return (error as { detail?: string } | undefined)?.detail === 'OPEN_BOOKING'
      ? 'openBooking'
      : 'moneyHeld';
  } catch {
    return 'offline';
  }
}

/** My account and profile, read again every time the screen comes back into view. */
export function useMe() {
  const [state, setState] = useState<Result<Me> | null>(null);
  const begin = useLatest();
  const reload = useCallback(async () => {
    const latest = begin();
    const next = await request(() => me());
    if (!latest()) return;
    // What was already here stays when it cannot be read again (spec 033), except when the answer is that the session is over.
    const stays = 'failure' in next && next.status !== 401;
    setState((shown) => (stays && shown && 'data' in shown ? shown : next));
  }, [begin]);
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );
  return { state, reload };
}

/** To start a search from; nothing when there is no profile or no connection. */
export async function myPostalCode(): Promise<string | null> {
  const result = await request(() => me());
  return 'data' in result ? (result.data.profile?.postalCode ?? null) : null;
}

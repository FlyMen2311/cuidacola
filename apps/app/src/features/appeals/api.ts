import { type AppealViewResponse, appeal, appealView } from '@cuidacola/api-client';

// Configures the client before any call goes out.
import '../profile/api';

export type AppealState = AppealViewResponse;

/** What the link of the email says, or why it does not work. */
export async function loadAppeal(
  token: string,
): Promise<{ data: AppealState } | { failure: 'linkGone' | 'offline' }> {
  try {
    const { data, response } = await appealView({ path: { token } });
    if (response?.ok && data) return { data };
    return { failure: response?.status === 404 ? 'linkGone' : 'offline' };
  } catch {
    return { failure: 'offline' };
  }
}

/** The translation key of why it was refused, or null when it went through. */
export async function sendAppeal(token: string, statement: string) {
  try {
    const { response } = await appeal({ path: { token }, body: { statement } });
    if (!response) return 'offline';
    if (response.ok) return null;
    if (response.status === 422) return 'appealShort';
    if (response.status === 404) return 'linkGone';
    return response.status === 409 ? 'appealClosed' : 'unknown';
  } catch {
    return 'offline';
  }
}

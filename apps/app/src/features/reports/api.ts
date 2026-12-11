import { reportBooking } from '@cuidacola/api-client';

// Configures the client before any call goes out.
import '../profile/api';

export const REASONS = ['no_show', 'unsafe', 'harassment', 'fraud', 'other'] as const;
export type Reason = (typeof REASONS)[number];

export async function sendReport(id: string, reason: Reason, details: string | null) {
  try {
    const { response } = await reportBooking({ path: { id }, body: { reason, details } });
    if (!response) return 'offline';
    if (response.ok) return null;
    return response.status === 409 ? 'alreadyReported' : 'unknown';
  } catch {
    return 'offline';
  }
}

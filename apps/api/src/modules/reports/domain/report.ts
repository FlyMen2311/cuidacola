export const REASONS = ['no_show', 'unsafe', 'harassment', 'fraud', 'other'] as const;
export type Reason = (typeof REASONS)[number];
export const MAX_DETAILS = 1000;

export interface Report {
  id: string;
  bookingId: string;
  reporterId: string;
  subjectId: string;
  reason: Reason;
  details: string | null;
}

import { z } from 'zod';

export const REPLY_REASONS = ['offensive', 'personal_data', 'spam', 'other'] as const;
export type ReplyReason = (typeof REPLY_REASONS)[number];

export interface ReplyReport {
  reason: ReplyReason | null;
  details: string;
  /** Who reports, only when there is no account to answer to. */
  contact: { name: string; email: string } | null;
}

/** What is missing before sending it, as a translation key under `errors`. */
export function replyReportProblem({ reason, details, contact }: ReplyReport): string | null {
  if (!reason) return 'reportNoReason';
  if (reason === 'other' && !details.trim()) return 'reportDetails';
  if (!contact) return null;
  if (!contact.name.trim()) return 'reportName';
  return z.email().safeParse(contact.email.trim()).success ? null : 'email';
}

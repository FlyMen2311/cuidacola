import { z } from 'zod';

export const REPLY_REASONS = ['offensive', 'personal_data', 'spam', 'other'] as const;
export type ReplyReason = (typeof REPLY_REASONS)[number];

export const REVIEW_REASONS = [
  'offensive',
  'personal_data',
  'spam',
  'not_this_care',
  'fake_or_pressured',
  'other',
] as const;
export type ReviewReason = (typeof REVIEW_REASONS)[number];

export const PROFILE_REASONS = [
  'offensive',
  'personal_data',
  'impersonation',
  'outside_or_spam',
  'danger',
  'false_claims',
  'other',
] as const;
export type ProfileReason = (typeof PROFILE_REASONS)[number];

/** Nobody can check these without knowing what is meant. */
const NEED_DETAILS: readonly string[] = [
  'not_this_care',
  'fake_or_pressured',
  'false_claims',
  'other',
];
export const needsDetails = (reason: string | null) =>
  reason !== null && NEED_DETAILS.includes(reason);

export interface TextReport<Reason extends string> {
  reason: Reason | null;
  details: string;
  /** Who reports, only when there is no account to answer to. */
  contact: { name: string; email: string } | null;
}

/** What is missing before sending it, as a translation key under `errors`. */
export function textReportProblem({ reason, details, contact }: TextReport<string>): string | null {
  if (!reason) return 'reportNoReason';
  if (needsDetails(reason) && !details.trim()) return 'reportDetails';
  if (!contact) return null;
  if (!contact.name.trim()) return 'reportName';
  return z.email().safeParse(contact.email.trim()).success ? null : 'email';
}

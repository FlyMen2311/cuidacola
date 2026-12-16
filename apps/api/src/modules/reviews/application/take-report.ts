import type { Reporter } from '../domain/reply-report.js';

/** Who reports, and where to write to them. */
export type Reporting = Reporter & { email: string };

/** A report of a text, whichever it is about. */
export interface NewReport<Reason extends string> {
  id: string;
  /** Empty when reported without an account; then there is a name and an email. */
  reporterId: string | null;
  name: string | null;
  email: string | null;
  reason: Reason;
  details: string | null;
}

/**
 * Saves a report that is already known to be well formed. Nobody without an account learns anything
 * from the answer: not whose an address is, nor whether it had reported the same (spec 016, FR-015).
 */
export async function takeReport<Reason extends string>(
  reporter: Reporting,
  authorEmail: string,
  said: { reason: Reason; details: string | null },
  {
    save,
    confirm,
  }: {
    save: (report: NewReport<Reason>) => Promise<'ADDED' | 'ALREADY_REPORTED'>;
    confirm: (email: string) => void;
  },
): Promise<'ALREADY_REPORTED' | null> {
  const account = 'userId' in reporter ? reporter.userId : null;
  const visitor = 'userId' in reporter ? null : reporter;
  const email = reporter.email.trim().toLowerCase();
  // The author without signing in, or someone using their address: an email would tell them that there
  // is a report, and a refusal whose address it is.
  if (visitor && email === authorEmail.toLowerCase()) return null;
  const added = await save({
    id: crypto.randomUUID(),
    reporterId: account,
    name: visitor?.name.trim() ?? null,
    email: visitor && email,
    reason: said.reason,
    details: said.details?.trim() || null,
  });
  if (added === 'ADDED') {
    confirm(email);
    return null;
  }
  // Without an account it is answered like the first time: telling them apart would let the author try
  // emails until finding who reported them.
  return account ? 'ALREADY_REPORTED' : null;
}

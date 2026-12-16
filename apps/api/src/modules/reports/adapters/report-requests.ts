import { ConflictException, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import type { SessionUser } from '../../identity/adapters/session.guard.js';
import type { Reporting } from '../application/take-report.js';

/** Who reports: the account if there is one, and if not the name and email they leave. */
export function reporterOf(
  user: SessionUser | undefined,
  { name, email }: { name?: string | undefined; email?: string | undefined },
): Reporting {
  if (user) return { userId: user.id, email: user.email };
  if (!name || !email) throw new UnprocessableEntityException('CONTACT_REQUIRED');
  return { name, email };
}

/** Answers why a report was not taken, if it was not. */
export function refuseReport(refusal: string | null): void {
  if (!refusal) return;
  if (refusal === 'NOT_FOUND') throw new NotFoundException(refusal);
  if (refusal === 'DETAILS_REQUIRED') throw new UnprocessableEntityException(refusal);
  throw new ConflictException(refusal);
}

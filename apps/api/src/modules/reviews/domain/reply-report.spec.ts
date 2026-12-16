import { describe, expect, it } from 'vitest';
import { decisionProblem, isOverdue, MIN_REASON, reportProblem } from './reply-report.js';

const reply = { authorId: 'sitter', reviewAuthorId: 'owner' };
const account = { userId: 'reader' };
const visitor = { name: 'Eva', email: 'eva@example.com' };

describe('reportProblem', () => {
  it('lets anyone report an answer they can read, with an account or without one', () => {
    expect(reportProblem(reply, account, 'offensive', null)).toBeNull();
    expect(reportProblem(reply, visitor, 'spam', null)).toBeNull();
    // Also the person it answers: it is a published text, not a booking.
    expect(reportProblem(reply, { userId: 'owner' }, 'offensive', null)).toBeNull();
  });

  it('does not let the author report their own answer', () => {
    expect(reportProblem(reply, { userId: 'sitter' }, 'offensive', null)).toBe('OWN_REPLY');
  });

  it('asks what happened when no reason fits', () => {
    expect(reportProblem(reply, account, 'other', null)).toBe('DETAILS_REQUIRED');
    expect(reportProblem(reply, account, 'other', '   ')).toBe('DETAILS_REQUIRED');
    expect(reportProblem(reply, account, 'other', 'Habla de otra persona')).toBeNull();
  });
});

describe('decisionProblem', () => {
  const reason = 'x'.repeat(MIN_REASON);
  const shown = { ...reply, hiddenBy: null, hidden: false, openReports: 1 };
  const hidden = { ...reply, hiddenBy: 'admin', hidden: true, openReports: 0 };

  it('needs a written reason, and spaces do not count', () => {
    expect(decisionProblem(shown, 'admin', 'hidden', 'x'.repeat(MIN_REASON - 1))).toBe(
      'REASON_TOO_SHORT',
    );
    expect(decisionProblem(shown, 'admin', 'hidden', ' '.repeat(MIN_REASON))).toBe(
      'REASON_TOO_SHORT',
    );
    expect(decisionProblem(shown, 'admin', 'hidden', reason)).toBeNull();
    expect(decisionProblem(shown, 'admin', 'kept', reason)).toBeNull();
  });

  it('is not for whoever wrote the answer or the review it answers', () => {
    expect(decisionProblem(shown, 'sitter', 'kept', reason)).toBe('CONFLICT_OF_INTEREST');
    expect(decisionProblem(shown, 'owner', 'hidden', reason)).toBe('CONFLICT_OF_INTEREST');
  });

  it('shows it again only by another administrator than the one who hid it', () => {
    expect(decisionProblem(hidden, 'admin', 'restored', reason)).toBe('CONFLICT_OF_INTEREST');
    expect(decisionProblem(hidden, 'other-admin', 'restored', reason)).toBeNull();
  });

  it('refuses what does not fit how the answer is now', () => {
    expect(decisionProblem(hidden, 'other-admin', 'hidden', reason)).toBe('ALREADY_DECIDED');
    expect(decisionProblem(hidden, 'other-admin', 'kept', reason)).toBe('ALREADY_DECIDED');
    expect(decisionProblem(shown, 'admin', 'restored', reason)).toBe('ALREADY_DECIDED');
  });

  it('refuses a second decision on the same reports, also when the first one kept the answer', () => {
    const decided = { ...shown, openReports: 0 };
    expect(decisionProblem(decided, 'admin', 'hidden', reason)).toBe('ALREADY_DECIDED');
    expect(decisionProblem(decided, 'admin', 'kept', reason)).toBe('ALREADY_DECIDED');
  });
});

describe('isOverdue', () => {
  it('is after 48 hours without a decision', () => {
    const now = new Date('2026-12-16T12:00:00Z');
    expect(isOverdue(new Date('2026-12-14T12:00:00Z'), now)).toBe(false);
    expect(isOverdue(new Date('2026-12-14T11:59:59Z'), now)).toBe(true);
  });
});

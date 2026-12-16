import { describe, expect, it } from 'vitest';
import { MIN_REASON } from '../../reports/domain/text-report.js';
import {
  isForAnother,
  measuresInForce,
  type ReviewOutcome,
  type ReviewState,
  reviewDecisionProblem,
  reviewOptions,
  reviewReportProblem,
} from './review-report.js';

const review = { authorId: 'owner', subjectId: 'sitter' };

describe('reviewReportProblem', () => {
  const visitor = { name: 'Eva', email: 'eva@example.com' };

  it('lets anyone report it, also the person it is about', () => {
    expect(reviewReportProblem(review, visitor, 'offensive', null)).toBeNull();
    expect(reviewReportProblem(review, { userId: 'reader' }, 'spam', null)).toBeNull();
    expect(reviewReportProblem(review, { userId: 'sitter' }, 'personal_data', null)).toBeNull();
  });

  it('does not let whoever wrote it', () => {
    expect(reviewReportProblem(review, { userId: 'owner' }, 'offensive', null)).toBe('OWN_REVIEW');
  });

  it.each(['not_this_care', 'fake_or_pressured', 'other'] as const)(
    'asks what happened when the reason is %s',
    (reason) => {
      expect(reviewReportProblem(review, visitor, reason, null)).toBe('DETAILS_REQUIRED');
      expect(reviewReportProblem(review, visitor, reason, '  ')).toBe('DETAILS_REQUIRED');
      expect(reviewReportProblem(review, visitor, reason, 'Nunca cuidé a su perro')).toBeNull();
    },
  );
});

describe('reviewDecisionProblem', () => {
  const reason = 'x'.repeat(MIN_REASON);
  const reported: ReviewState = {
    ...review,
    hasComment: true,
    commentHidden: false,
    withdrawn: false,
    measuresBy: [],
    openReports: 1,
  };
  const hidden = { ...reported, commentHidden: true, measuresBy: ['admin'], openReports: 0 };
  const withdrawn = { ...reported, withdrawn: true, measuresBy: ['admin'], openReports: 0 };
  const ask = (
    state: ReviewState,
    outcome: Parameters<typeof reviewDecisionProblem>[2]['outcome'],
    over: { admin?: string; reason?: string; cause?: 'fake' | null } = {},
  ) =>
    reviewDecisionProblem(state, over.admin ?? 'admin', {
      outcome,
      reason: over.reason ?? reason,
      cause: over.cause ?? null,
    });

  it('keeps it, hides its comment or withdraws it when someone reported it', () => {
    expect(ask(reported, 'kept')).toBeNull();
    expect(ask(reported, 'comment_hidden')).toBeNull();
    expect(ask(reported, 'withdrawn', { cause: 'fake' })).toBeNull();
  });

  it('needs a written reason, and spaces do not count', () => {
    expect(ask(reported, 'kept', { reason: ' '.repeat(MIN_REASON) })).toBe('REASON_TOO_SHORT');
    expect(ask(reported, 'kept', { reason: 'x'.repeat(MIN_REASON - 1) })).toBe('REASON_TOO_SHORT');
  });

  it('withdraws it, with its stars, only for one of the causes', () => {
    expect(ask(reported, 'withdrawn')).toBe('CAUSE_REQUIRED');
  });

  it('has no comment to hide when there are only stars, but may withdraw them', () => {
    const stars = { ...reported, hasComment: false };
    expect(ask(stars, 'comment_hidden')).toBe('NO_COMMENT');
    expect(ask(stars, 'withdrawn', { cause: 'fake' })).toBeNull();
  });

  it('decides nothing without a report waiting', () => {
    const quiet = { ...reported, openReports: 0 };
    expect(ask(quiet, 'kept')).toBe('ALREADY_DECIDED');
    expect(ask(quiet, 'comment_hidden')).toBe('ALREADY_DECIDED');
    expect(ask(quiet, 'withdrawn', { cause: 'fake' })).toBe('ALREADY_DECIDED');
    expect(ask(quiet, 'restored', { admin: 'other' })).toBe('ALREADY_DECIDED');
  });

  it('may still withdraw the stars when the comment is hidden and it is reported again', () => {
    const again = { ...hidden, openReports: 1 };
    expect(ask(again, 'kept')).toBeNull();
    expect(ask(again, 'withdrawn', { cause: 'fake' })).toBeNull();
    expect(ask(again, 'comment_hidden')).toBe('ALREADY_DECIDED');
  });

  it('only undoes what was withdrawn, whatever arrived later', () => {
    const late = { ...withdrawn, openReports: 1 };
    for (const outcome of ['kept', 'comment_hidden', 'withdrawn'] as const) {
      expect(ask(late, outcome, { admin: 'other', cause: 'fake' })).toBe('ALREADY_DECIDED');
    }
    expect(ask(late, 'restored', { admin: 'other' })).toBeNull();
  });

  it('is undone by an administrator who took none of the measures in force', () => {
    expect(ask(hidden, 'restored')).toBe('CONFLICT_OF_INTEREST');
    expect(ask(hidden, 'restored', { admin: 'other' })).toBeNull();
    const twice = { ...withdrawn, commentHidden: true, measuresBy: ['admin', 'other'] };
    expect(ask(twice, 'restored', { admin: 'other' })).toBe('CONFLICT_OF_INTEREST');
    expect(ask(twice, 'restored', { admin: 'third' })).toBeNull();
  });

  it('is not for whoever wrote it or whom it is about', () => {
    for (const admin of ['owner', 'sitter']) {
      expect(ask(reported, 'kept', { admin })).toBe('CONFLICT_OF_INTEREST');
      expect(ask(hidden, 'restored', { admin })).toBe('CONFLICT_OF_INTEREST');
      expect(reviewOptions(reported, admin)).toEqual([]);
    }
  });

  it('tells beforehand what this administrator may decide', () => {
    expect(reviewOptions(reported, 'admin')).toEqual(['kept', 'comment_hidden', 'withdrawn']);
    expect(reviewOptions({ ...reported, hasComment: false }, 'admin')).toEqual([
      'kept',
      'withdrawn',
    ]);
    // Who hid it may answer a new report, but not undo it.
    const again = { ...hidden, openReports: 1 };
    expect(reviewOptions(again, 'admin')).toEqual(['kept', 'withdrawn']);
    expect(reviewOptions(again, 'other')).toEqual(['kept', 'withdrawn', 'restored']);
    expect(reviewOptions(withdrawn, 'other')).toEqual(['restored']);
  });

  it('tells apart having nothing to decide from having to leave it to someone else', () => {
    expect(isForAnother(hidden, 'admin')).toBe(true);
    expect(isForAnother(hidden, 'other')).toBe(false);
    expect(isForAnother(reported, 'sitter')).toBe(true);
    expect(isForAnother({ ...reported, openReports: 0 }, 'admin')).toBe(false);
  });
});

describe('measuresInForce', () => {
  const by = (decidedBy: string, outcome: ReviewOutcome) => ({ decidedBy, outcome });

  it('is who hid or withdrew it since it was last shown again', () => {
    expect(measuresInForce([by('eva', 'kept')])).toEqual([]);
    const both = [by('eva', 'comment_hidden'), by('ana', 'kept'), by('leo', 'withdrawn')];
    expect(measuresInForce(both)).toEqual(['eva', 'leo']);
    expect(measuresInForce([...both, by('mar', 'restored')])).toEqual([]);
    expect(measuresInForce([...both, by('mar', 'restored'), by('mar', 'withdrawn')])).toEqual([
      'mar',
    ]);
  });
});

import { describe, expect, it } from 'vitest';

import { textReportProblem } from './text-report';

const said = { reason: 'spam' as const, details: '', contact: null };

describe('textReportProblem', () => {
  it('needs only a reason from someone with an account', () => {
    expect(textReportProblem({ ...said, reason: null })).toBe('reportNoReason');
    expect(textReportProblem(said)).toBeNull();
  });

  it('asks what happened when no reason fits', () => {
    expect(textReportProblem({ ...said, reason: 'other', details: '  ' })).toBe('reportDetails');
    expect(textReportProblem({ ...said, reason: 'other', details: 'Habla de mí' })).toBeNull();
  });

  it.each(['not_this_care', 'fake_or_pressured', 'false_claims'] as const)(
    'asks what is wrong when it is reported for %s',
    (reason) => {
      expect(textReportProblem({ ...said, reason })).toBe('reportDetails');
      expect(textReportProblem({ ...said, reason, details: 'Nunca vino' })).toBeNull();
    },
  );

  it('asks for a name and an email that works without an account', () => {
    const ask = (name: string, email: string) =>
      textReportProblem({ ...said, contact: { name, email } });
    expect(ask(' ', 'eva@example.com')).toBe('reportName');
    expect(ask('Eva', '')).toBe('email');
    expect(ask('Eva', 'eva@')).toBe('email');
    expect(ask('Eva', ' eva@example.com ')).toBeNull();
  });
});

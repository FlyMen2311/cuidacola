import { describe, expect, it } from 'vitest';

import { replyReportProblem } from './reply-report';

const said = { reason: 'spam' as const, details: '', contact: null };

describe('replyReportProblem', () => {
  it('needs only a reason from someone with an account', () => {
    expect(replyReportProblem({ ...said, reason: null })).toBe('reportNoReason');
    expect(replyReportProblem(said)).toBeNull();
  });

  it('asks what happened when no reason fits', () => {
    expect(replyReportProblem({ ...said, reason: 'other', details: '  ' })).toBe('reportDetails');
    expect(replyReportProblem({ ...said, reason: 'other', details: 'Habla de mí' })).toBeNull();
  });

  it('asks for a name and an email that works without an account', () => {
    const ask = (name: string, email: string) =>
      replyReportProblem({ ...said, contact: { name, email } });
    expect(ask(' ', 'eva@example.com')).toBe('reportName');
    expect(ask('Eva', '')).toBe('email');
    expect(ask('Eva', 'eva@')).toBe('email');
    expect(ask('Eva', ' eva@example.com ')).toBeNull();
  });
});

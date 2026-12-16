import { describe, expect, it, vi } from 'vitest';
import type { ReplyReportRepository } from './reply-report-repository.port.js';
import { ReplyReports } from './reply-reports.js';

describe('ReplyReports', () => {
  it('keeps the report and the decision when the email cannot be sent', async () => {
    const log = vi.fn();
    const repository = {
      readable: async () => ({ authorId: 'a', reviewAuthorId: 'b', authorEmail: 'a@example.com' }),
      add: async () => 'ADDED',
      decide: async () => ({
        author: { email: 'a@example.com', body: 'Hola' },
        reporters: [{ email: 'c@example.com', reportedAt: new Date() }],
      }),
    } as unknown as ReplyReportRepository;
    const mailer = { send: async () => Promise.reject(new Error('sin red')) };
    const reports = new ReplyReports(repository, mailer, log);

    const reporter = { userId: 'c', email: 'c@example.com' };
    expect(await reports.file(reporter, 'r', { reason: 'spam', details: null })).toBeNull();
    const decision = { replyId: 'r', adminId: 'z', outcome: 'hidden' as const, reason: 'x' };
    expect(await reports.decide(decision)).toBeNull();
    await vi.waitFor(() => expect(log).toHaveBeenCalledTimes(3));
    // The log is not a place for addresses.
    expect(log.mock.calls.flat().join()).not.toContain('@');
  });
});

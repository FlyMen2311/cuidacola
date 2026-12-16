import { describe, expect, it } from 'vitest';
import { isOverdue } from './text-report.js';

describe('isOverdue', () => {
  it('is after 48 hours without a decision', () => {
    const now = new Date('2026-12-16T12:00:00Z');
    expect(isOverdue(new Date('2026-12-14T12:00:00Z'), now)).toBe(false);
    expect(isOverdue(new Date('2026-12-14T11:59:59Z'), now)).toBe(true);
  });
});

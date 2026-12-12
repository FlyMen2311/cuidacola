import { describe, expect, it } from 'vitest';
import { decisionProblem, isPriority, statementProblem } from './moderation.js';

const now = new Date('2026-12-12T10:00:00Z');
const reason = 'Hemos leído el chat y hay amenazas claras.';
const inDays = (n: number) => new Date(now.getTime() + n * 24 * 60 * 60 * 1000);

describe('deciding about a report', () => {
  it('needs a reason that says something', () => {
    expect(decisionProblem('warning', 'no', null, now)).toBe('REASON_TOO_SHORT');
    expect(decisionProblem('warning', ' '.repeat(40), null, now)).toBe('REASON_TOO_SHORT');
    expect(decisionProblem('warning', reason, null, now)).toBeNull();
  });

  it('lets a suspension end on a date within a year, or have none', () => {
    expect(decisionProblem('suspension', reason, null, now)).toBeNull();
    expect(decisionProblem('suspension', reason, inDays(30), now)).toBeNull();
    expect(decisionProblem('suspension', reason, inDays(-1), now)).toBe('BAD_DATE');
    expect(decisionProblem('suspension', reason, inDays(400), now)).toBe('BAD_DATE');
  });

  it('gives a date only to a suspension', () => {
    expect(decisionProblem('warning', reason, inDays(5), now)).toBe('BAD_DATE');
    expect(decisionProblem('no_action', reason, inDays(5), now)).toBe('BAD_DATE');
  });

  it('puts a person reported by three others first', () => {
    expect(isPriority(2)).toBe(false);
    expect(isPriority(3)).toBe(true);
  });
});

describe('asking for a review', () => {
  it('needs a statement that says something', () => {
    expect(statementProblem('no')).toBe('STATEMENT_TOO_SHORT');
    expect(statementProblem(' '.repeat(40))).toBe('STATEMENT_TOO_SHORT');
    expect(statementProblem('Fue un malentendido con el cliente y tengo los mensajes.')).toBeNull();
  });
});

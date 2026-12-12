import { describe, expect, it } from 'vitest';

import type { Booking } from '../../bookings/domain/booking.js';
import {
  type Dispute,
  mayRequestReview,
  mayRespond,
  openProblem,
  refundOf,
  respondBy,
  reviewUntil,
} from './dispute.js';
import { mayChangeEvidence } from './evidence.js';

const booking = { status: 'accepted', to: '2027-03-12' } as Pick<Booking, 'status' | 'to'>;
const opened = new Date('2027-03-13T10:00:00Z');
const dispute = (change: Partial<Dispute> = {}): Dispute => ({
  bookingId: 'b',
  openedBy: 'owner',
  reason: 'no_show',
  description: 'No vino a recoger al perro',
  status: 'open',
  openedAt: opened,
  respondBy: respondBy(opened),
  response: null,
  respondedAt: null,
  ...change,
});

describe('opening a dispute', () => {
  it('is possible only in the two days after the care, with the money held', () => {
    for (const today of ['2027-03-13', '2027-03-14']) {
      expect(openProblem(booking, 'held', null, today), today).toBeNull();
    }
    // The last day itself is still the care; the third day after, the money has gone.
    expect(openProblem(booking, 'held', null, '2027-03-12')).toBe('NOT_ALLOWED');
    expect(openProblem(booking, 'held', null, '2027-03-15')).toBe('NOT_ALLOWED');
  });

  it('needs money held, and a booking that was accepted', () => {
    expect(openProblem(booking, 'unpaid', null, '2027-03-13')).toBe('NOT_ALLOWED');
    expect(openProblem(booking, 'released', null, '2027-03-13')).toBe('NOT_ALLOWED');
    expect(openProblem({ ...booking, status: 'cancelled' }, 'held', null, '2027-03-13')).toBe(
      'NOT_ALLOWED',
    );
  });

  it('happens once per booking', () => {
    expect(openProblem(booking, 'held', dispute(), '2027-03-13')).toBe('ALREADY_OPEN');
  });
});

describe('answering a dispute', () => {
  it('is for the other side, once, within 48 hours', () => {
    expect(respondBy(opened).toISOString()).toBe('2027-03-15T10:00:00.000Z');
    const during = new Date('2027-03-15T09:59:00Z');
    expect(mayRespond(dispute(), 'sitter', during)).toBe(true);
    expect(mayRespond(dispute(), 'owner', during)).toBe(false);
    expect(mayRespond(dispute(), 'sitter', new Date('2027-03-15T10:00:00Z'))).toBe(true);
    expect(mayRespond(dispute(), 'sitter', new Date('2027-03-15T10:00:01Z'))).toBe(false);
    expect(mayRespond(dispute({ response: 'No es así' }), 'sitter', during)).toBe(false);
    expect(mayRespond(dispute({ status: 'resolved' }), 'sitter', during)).toBe(false);
  });
});

describe('deciding a dispute', () => {
  const reason = 'Hay mensajes que prueban que sí estuvo.';

  it('gives everything to one side or shares it', () => {
    expect(refundOf('release', 1000, undefined, reason)).toBe(0);
    expect(refundOf('refund', 1000, undefined, reason)).toBe(1000);
    expect(refundOf('split', 1000, 400, reason)).toBe(400);
  });

  it('shares only a part that leaves something to each side', () => {
    for (const amount of [undefined, 0, 1000, 1500, -3]) {
      expect(refundOf('split', 1000, amount, reason), String(amount)).toBe('BAD_AMOUNT');
    }
  });

  it('never without saying why', () => {
    expect(refundOf('refund', 1000, undefined, 'porque sí')).toBe('REASON_TOO_SHORT');
    expect(refundOf('release', 1000, undefined, '   '.repeat(20))).toBe('REASON_TOO_SHORT');
  });
});

describe('asking for a review', () => {
  const decidedAt = new Date('2026-12-12T10:00:00Z');
  const decided = { status: 'decided' } as const;
  const first = (outcome: 'release' | 'refund' | 'split') =>
    ({ round: 1, outcome, decidedAt }) as const;
  const inTime = new Date('2026-12-15T10:00:00Z');

  it('is for the side that did not get everything it could', () => {
    expect(mayRequestReview(decided, first('release'), 'owner', inTime)).toBe(true);
    expect(mayRequestReview(decided, first('release'), 'sitter', inTime)).toBe(false);
    expect(mayRequestReview(decided, first('refund'), 'sitter', inTime)).toBe(true);
    expect(mayRequestReview(decided, first('refund'), 'owner', inTime)).toBe(false);
    expect(mayRequestReview(decided, first('split'), 'owner', inTime)).toBe(true);
    expect(mayRequestReview(decided, first('split'), 'sitter', inTime)).toBe(true);
  });

  it('lasts seven days from the decision', () => {
    expect(reviewUntil(decidedAt).toISOString()).toBe('2026-12-19T10:00:00.000Z');
    const before = new Date('2026-12-19T09:59:59Z');
    const after = new Date('2026-12-19T10:00:00Z');
    expect(mayRequestReview(decided, first('split'), 'owner', before)).toBe(true);
    expect(mayRequestReview(decided, first('split'), 'owner', after)).toBe(false);
  });

  it('is only for a first decision still waiting, never for the review itself', () => {
    expect(mayRequestReview({ status: 'review' }, first('split'), 'owner', inTime)).toBe(false);
    expect(mayRequestReview({ status: 'resolved' }, first('split'), 'owner', inTime)).toBe(false);
    expect(mayRequestReview({ status: 'open' }, first('split'), 'owner', inTime)).toBe(false);
    expect(mayRequestReview(decided, { ...first('split'), round: 2 }, 'owner', inTime)).toBe(false);
    expect(mayRequestReview(decided, undefined, 'owner', inTime)).toBe(false);
  });
});

describe('changing the evidence of a dispute', () => {
  const during = new Date('2027-03-14T10:00:00Z');
  const after = new Date(respondBy(opened).getTime() + 1);

  it('is open to the side that opened it until it is decided', () => {
    expect(mayChangeEvidence(dispute(), 'owner', during)).toBe(true);
    expect(mayChangeEvidence(dispute(), 'owner', after)).toBe(true);
  });

  it('is open to the other side only while it can still answer', () => {
    expect(mayChangeEvidence(dispute(), 'sitter', during)).toBe(true);
    expect(mayChangeEvidence(dispute(), 'sitter', after)).toBe(false);
  });

  it('is fixed once somebody decided', () => {
    for (const status of ['decided', 'review', 'resolved'] as const) {
      expect(mayChangeEvidence(dispute({ status }), 'owner', during), status).toBe(false);
      expect(mayChangeEvidence(dispute({ status }), 'sitter', during), status).toBe(false);
    }
  });
});

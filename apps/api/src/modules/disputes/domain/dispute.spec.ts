import { describe, expect, it } from 'vitest';

import type { Booking } from '../../bookings/domain/booking.js';
import { type Dispute, mayRespond, openProblem, refundOf, respondBy } from './dispute.js';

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

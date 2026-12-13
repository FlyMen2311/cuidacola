import { describe, expect, it } from 'vitest';
import type { Booking, Status } from './booking.js';
import { chatOpen } from './chat.js';

const stay = { from: '2027-03-01', to: '2027-03-04' };
const booking = (status: Status | 'awaiting_payment') =>
  (status === 'awaiting_payment'
    ? { ...stay, status: 'accepted', paid: false, acceptedAt: new Date() }
    : { ...stay, status, paid: true }) as Booking;

describe('chat', () => {
  it.each([
    ['requested', '2027-02-20', true],
    ['requested', '2027-03-02', false],
    ['accepted', '2027-03-02', true],
    ['awaiting_payment', '2027-02-20', true],
    ['accepted', '2027-03-18', true],
    ['accepted', '2027-03-19', false],
    ['declined', '2027-02-20', false],
    ['cancelled', '2027-02-20', false],
  ] as const)('%s on %s is open: %s', (status, now, open) => {
    expect(chatOpen(booking(status), now)).toBe(open);
  });
});

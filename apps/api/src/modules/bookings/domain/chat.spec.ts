import { describe, expect, it } from 'vitest';
import type { Booking, Status } from './booking.js';
import { chatOpen } from './chat.js';

const booking = (status: Status) =>
  ({ status, paid: true, from: '2027-03-01', to: '2027-03-04' }) as Booking;

describe('chat', () => {
  it.each([
    ['requested', '2027-02-20', true],
    ['requested', '2027-03-02', false],
    ['accepted', '2027-03-02', true],
    ['accepted', '2027-03-18', true],
    ['accepted', '2027-03-19', false],
    ['declined', '2027-02-20', false],
    ['cancelled', '2027-02-20', false],
  ] as const)('%s on %s is open: %s', (status, now, open) => {
    expect(chatOpen(booking(status), now)).toBe(open);
  });
});

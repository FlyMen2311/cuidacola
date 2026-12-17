import type { BookingResponse } from '@cuidacola/api-client';
import { describe, expect, it } from 'vitest';

import { grouped, myTurn, pending } from './groups';

type Booking = BookingResponse;

const booking = (id: string, changes: Partial<Booking> = {}) =>
  ({
    id,
    role: 'owner',
    status: 'requested',
    choices: [],
    unread: 0,
    disputeToAnswer: false,
    ...changes,
  }) as unknown as Booking;

const asSitter = { role: 'sitter', choices: ['accepted', 'declined'] } as const;

describe('myTurn', () => {
  it.each([
    ['the owner of one asked for', { status: 'requested', choices: ['cancelled'] }, null],
    ['the sitter of one asked for', { status: 'requested', ...asSitter }, 'answer'],
    ['the owner of one to pay', { status: 'awaiting_payment' }, 'pay'],
    ['the sitter of one to pay', { status: 'awaiting_payment', role: 'sitter' }, null],
    ['the owner of a confirmed one', { status: 'accepted' }, null],
    ['the sitter of a confirmed one', { status: 'accepted', role: 'sitter' }, null],
    ['a finished one', { status: 'completed' }, null],
    ['a finished one with a dispute', { status: 'completed', disputeToAnswer: true }, 'dispute'],
    ['a declined one', { status: 'declined' }, null],
    ['a cancelled one', { status: 'cancelled' }, null],
    ['an expired one', { status: 'expired', role: 'sitter' }, null],
  ] as const)('%s', (_, changes, expected) => {
    expect(myTurn(booking('a', changes as unknown as Partial<Booking>))).toBe(expected);
  });
});

describe('grouped', () => {
  it('puts first what waits for me, then what is ahead and then what is over', () => {
    // As the API gives them: by date, soonest first.
    const all = [
      booking('old', { status: 'completed' }),
      booking('disputed', { status: 'completed', disputeToAnswer: true }),
      booking('cancelled', { status: 'cancelled' }),
      booking('expired', { status: 'expired' }),
      booking('confirmed', { status: 'accepted' }),
      booking('to pay', { status: 'awaiting_payment' }),
      booking('they pay', { status: 'awaiting_payment', role: 'sitter' }),
      booking('asked', { status: 'requested' }),
      booking('to answer', { status: 'requested', ...asSitter } as unknown as Partial<Booking>),
      booking('declined', { status: 'declined' }),
    ];
    const groups = grouped(all).map(({ key, bookings }) => [key, bookings.map((one) => one.id)]);
    expect(groups).toEqual([
      ['mine', ['disputed', 'to pay', 'to answer']],
      ['ahead', ['confirmed', 'they pay', 'asked']],
      // The most recent first.
      ['over', ['declined', 'expired', 'cancelled', 'old']],
    ]);
  });

  it('leaves out the empty groups', () => {
    expect(grouped([])).toEqual([]);
    expect(grouped([booking('a', { status: 'cancelled' })]).map((one) => one.key)).toEqual([
      'over',
    ]);
  });
});

it('counts what waits for me and the messages not read', () => {
  expect(pending([])).toBe(0);
  expect(
    pending([
      booking('a', { status: 'awaiting_payment', unread: 2 }),
      booking('b', { status: 'accepted', unread: 1 }),
      booking('c', { status: 'completed' }),
    ]),
  ).toBe(4);
});

import type { BookingResponse as Booking } from '@cuidacola/api-client';
import { describe, expect, it } from 'vitest';

import { nextStep } from './next-step';

const TODAY = '2026-12-17';
const step = (changes: object, known: Partial<Parameters<typeof nextStep>[1]> = {}) =>
  nextStep(
    {
      role: 'owner',
      status: 'requested',
      choices: [],
      to: '2026-12-16',
      cancelledBy: null,
      disputeToAnswer: false,
      ...changes,
    } as unknown as Booking,
    { canReview: false, disputed: false, today: TODAY, ...known },
  );

describe('nextStep: what it says and the one thing to do, for each state and each side', () => {
  const answerable = ['accepted', 'declined'];
  it.each([
    ['requested', 'owner', {}, 'wait', 'write'],
    ['requested', 'sitter', { choices: answerable }, 'answer', 'answer'],
    ['awaiting_payment', 'owner', {}, 'pay', 'pay'],
    ['awaiting_payment', 'sitter', {}, 'waitPayment', 'write'],
    ['accepted', 'owner', {}, 'confirmed', 'write'],
    ['accepted', 'sitter', {}, 'confirmed', 'write'],
    ['completed', 'owner', {}, 'done', 'write'],
    ['completed', 'sitter', {}, 'done', 'write'],
    ['declined', 'owner', {}, 'declinedByThem', null],
    ['declined', 'sitter', {}, 'declinedByMe', null],
    ['cancelled', 'owner', { cancelledBy: 'owner' }, 'cancelledByOwner', null],
    ['cancelled', 'sitter', { cancelledBy: 'owner' }, 'cancelledByOwner', null],
    ['cancelled', 'owner', { cancelledBy: 'sitter' }, 'cancelledBySitter', null],
    ['cancelled', 'sitter', { cancelledBy: 'sitter' }, 'cancelledBySitter', null],
    // From before it was written down who did it.
    ['cancelled', 'owner', { cancelledBy: null }, 'cancelled', null],
    ['expired', 'owner', {}, 'expired', null],
    ['expired', 'sitter', {}, 'expired', null],
  ])('%s, %s', (status, role, changes, says, action) => {
    expect(step({ status, role, ...changes })).toEqual({ says, action });
  });

  it.each(['owner', 'sitter'])('asks the %s to review a finished care while they can', (role) => {
    expect(step({ status: 'completed', role }, { canReview: true })).toEqual({
      says: 'review',
      action: 'review',
    });
  });

  it('puts the dispute before anything else', () => {
    const finished = { status: 'completed', disputeToAnswer: true };
    expect(step(finished, { canReview: true, disputed: true })).toEqual({
      says: 'dispute',
      action: 'dispute',
    });
  });

  it('says that there is a dispute, and lets the rest be done', () => {
    expect(step({ status: 'completed' }, { disputed: true })).toEqual({
      says: 'disputed',
      action: 'write',
    });
    expect(step({ status: 'completed' }, { disputed: true, canReview: true })).toEqual({
      says: 'disputed',
      action: 'review',
    });
  });

  it('does not offer to write when the conversation is closed, 14 days after the care', () => {
    expect(step({ status: 'completed', to: '2026-12-03' }).action).toBe('write');
    expect(step({ status: 'completed', to: '2026-12-02' }).action).toBeNull();
  });
});

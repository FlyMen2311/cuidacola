import { describe, expect, it } from 'vitest';

import { changedSince, hideChoices, measureChoices, together } from './profile-decision';

describe('measureChoices', () => {
  it('offers the two measures at once only when each one can be taken', () => {
    expect(measureChoices(['kept', 'photo_removed', 'hidden', 'suspended'])).toEqual([
      'kept',
      'photo_removed',
      'hidden',
      'both',
      'suspended',
    ]);
    expect(measureChoices(['kept', 'hidden', 'suspended'])).toEqual([
      'kept',
      'hidden',
      'suspended',
    ]);
    expect(measureChoices(['restored'])).toEqual(['restored']);
  });
});

describe('hideChoices', () => {
  it('leaves out what is hidden already', () => {
    expect(hideChoices([])).toEqual(['name', 'description', 'name_description']);
    expect(hideChoices(['description'])).toEqual(['name']);
  });
});

describe('changedSince', () => {
  const copy = { firstName: 'Vera', lastInitial: 'S', city: 'Valencia', description: 'Hola' };
  it('says what is not as it was reported', () => {
    expect(changedSince(copy, copy)).toEqual([]);
    expect(changedSince(copy, { ...copy, lastInitial: 'T', description: 'Adiós' })).toEqual([
      'name',
      'description',
    ]);
    expect(changedSince(copy, { ...copy, city: 'Gandia' })).toEqual(['city']);
  });
});

describe('together', () => {
  it('puts in one what was decided at once', () => {
    const at = (decidedAt: string, outcome: 'kept' | 'hidden' | 'photo_removed') => ({
      decidedAt,
      outcome,
      reason: decidedAt,
      byMe: true,
    });
    expect(together([at('1', 'kept'), at('2', 'hidden'), at('2', 'photo_removed')])).toEqual([
      { decidedAt: '1', outcomes: ['kept'], reason: '1', byMe: true },
      { decidedAt: '2', outcomes: ['hidden', 'photo_removed'], reason: '2', byMe: true },
    ]);
  });
});

import { describe, expect, it } from 'vitest';

import {
  changedSince,
  hideChoices,
  measureChoices,
  outcomesOf,
  statusOf,
  takesPhotos,
  together,
} from './profile-decision';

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
  const copy = {
    firstName: 'Vera',
    lastInitial: 'S',
    city: 'Valencia',
    description: 'Hola',
    gallery: [
      { id: 'a', caption: 'El salón' },
      { id: 'b', caption: null },
    ],
  };
  it('says what is not as it was reported', () => {
    expect(changedSince(copy, copy)).toEqual([]);
    expect(changedSince(copy, { ...copy, lastInitial: 'T', description: 'Adiós' })).toEqual([
      'name',
      'description',
    ]);
    expect(changedSince(copy, { ...copy, city: 'Gandia' })).toEqual(['city']);
  });

  it('notices a photo that is gone, a new one, another order and another description', () => {
    const [a, b] = copy.gallery as [(typeof copy.gallery)[0], (typeof copy.gallery)[0]];
    for (const gallery of [
      [b],
      [a, b, { id: 'c', caption: null }],
      [b, a],
      [a, { ...b, caption: 'x' }],
    ]) {
      expect(changedSince(copy, { ...copy, gallery })).toEqual(['gallery']);
    }
    // Reported with one that is not there any more, and another in its place.
    const was = { ...copy, gallery: [{ id: null, caption: null }] };
    expect(changedSince(was, { ...copy, gallery: [{ id: 'n', caption: null }] })).toEqual([
      'gallery',
    ]);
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

describe('photos of the gallery', () => {
  const options = ['kept', 'photo_removed', 'gallery_removed', 'hidden', 'suspended'] as const;

  it('can go alone or with the measures about the profile, never with the others', () => {
    const takes = (
      Object.keys({
        kept: 0,
        photo_removed: 0,
        gallery_removed: 0,
        hidden: 0,
        both: 0,
        suspended: 0,
      }) as Parameters<typeof takesPhotos>[0][]
    ).filter((one) => takesPhotos(one, [...options]));
    expect(takes).toEqual(['photo_removed', 'gallery_removed', 'hidden', 'both']);
    expect(takesPhotos('hidden', ['kept', 'hidden'])).toBe(false);
  });

  it('are one more line of what is decided', () => {
    expect(outcomesOf('both', ['a'])).toEqual(['photo_removed', 'hidden', 'gallery_removed']);
    expect(outcomesOf('both', [])).toEqual(['photo_removed', 'hidden']);
    expect(outcomesOf('gallery_removed', ['a'])).toEqual(['gallery_removed']);
  });

  it('leave nothing to correct', () => {
    const standing = {
      hidden: [],
      photoRemoved: false,
      galleryRemoved: true,
      suspended: false,
      corrected: false,
    };
    expect(statusOf(standing)).toBe('gallery');
    expect(statusOf({ ...standing, photoRemoved: true })).toBe('pending');
    expect(statusOf({ ...standing, corrected: true })).toBe('corrected');
    expect(statusOf({ ...standing, suspended: true })).toBe('suspended');
  });
});

import { describe, expect, it } from 'vitest';
import { normalizePhone, type Profile, publicView } from './profile.js';

const profile: Profile = {
  userId: 'u1',
  firstName: 'Ana',
  lastName: 'garcía López',
  postalCode: '46006',
  city: 'Valencia',
  phone: '+34612345678',
  sitterEnabled: false,
  photoKey: null,
};

describe('public view (SC-003)', () => {
  it('shows only the name, the last initial and the town', () => {
    expect(publicView(profile)).toEqual({
      id: 'u1',
      firstName: 'Ana',
      lastInitial: 'G',
      city: 'Valencia',
      photoKey: null,
    });
  });
});

describe('phone numbers', () => {
  it.each([
    ['612 345 678', '+34612345678'],
    ['+34 612-345-678', '+34612345678'],
    ['+351912345678', '+351912345678'],
  ])('writes %s in international form', (typed, stored) => {
    expect(normalizePhone(typed)).toBe(stored);
  });

  it.each(['12', 'no tengo', '512345678', '+0123456789'])('rejects %s', (typed) => {
    expect(normalizePhone(typed)).toBeNull();
  });
});

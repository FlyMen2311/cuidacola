import { describe, expect, it } from 'vitest';

import { sectionOf } from './section';

describe('sectionOf', () => {
  it('names the line of the account menu that each address belongs to', () => {
    expect(sectionOf('/profile')).toBe('profile');
    expect(sectionOf('/pets')).toBe('pets');
    expect(sectionOf('/sitter')).toBe('offer');
    expect(sectionOf('/gallery')).toBe('gallery');
    expect(sectionOf('/data')).toBe('data');
    expect(sectionOf('/blocked')).toBe('blocked');
  });

  it('marks «Mis mascotas» while one pet is open', () => {
    expect(sectionOf('/pet')).toBe('pets');
  });

  it('ignores a trailing slash', () => {
    expect(sectionOf('/pets/')).toBe('pets');
  });

  it('marks nothing outside the account', () => {
    expect(sectionOf('/')).toBeNull();
    expect(sectionOf('/bookings')).toBeNull();
    expect(sectionOf('/account')).toBeNull();
    expect(sectionOf('/sitters/abc')).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import { profileSchema } from './schema';

const valid = {
  firstName: 'Ana',
  lastName: 'García',
  postalCode: '46006',
  city: 'Valencia',
  phone: '',
  role: 'search',
};

describe('profile form', () => {
  it.each(['', '612 345 678', '+351 912 345 678'])('accepts the phone "%s"', (phone) => {
    expect(profileSchema.safeParse({ ...valid, phone }).success).toBe(true);
  });

  it.each([
    [{ postalCode: '99999' }, 'postalCode'],
    [{ phone: '123' }, 'phone'],
    [{ lastName: ' ' }, 'required'],
  ])('rejects %o', (wrong, message) => {
    const result = profileSchema.safeParse({ ...valid, ...wrong });
    expect(result.error?.issues[0]?.message).toBe(message);
  });
});

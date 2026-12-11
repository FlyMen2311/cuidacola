import { describe, expect, it } from 'vitest';

import es from '../../i18n/es.json';
import { errorKey } from './errors';
import { signInSchema, signUpSchema } from './schemas';

const valid = {
  name: 'Ana',
  email: ' ana@example.com ',
  password: 'una-clave-larga',
  isAdult: true,
  acceptTerms: true,
};

describe('sign-up form', () => {
  it('trims the email', () => {
    expect(signUpSchema.parse(valid).email).toBe('ana@example.com');
  });

  it('names a translated message for every invalid field', () => {
    const result = signUpSchema.safeParse({
      name: '',
      email: 'no',
      password: '123',
      isAdult: false,
      acceptTerms: false,
    });
    const keys = result.error?.issues.map((issue) => issue.message) ?? [];
    expect(keys.sort()).toEqual(['acceptTerms', 'email', 'isAdult', 'passwordShort', 'required']);
    for (const key of keys) expect(es.errors).toHaveProperty(key);
  });

  it('asks for the password on sign-in', () => {
    expect(signInSchema.safeParse({ email: 'a@b.es', password: '' }).success).toBe(false);
  });
});

describe('errorKey', () => {
  it.each([
    [{ status: 401, code: 'INVALID_EMAIL_OR_PASSWORD' }, 'credentials'],
    [{ status: 429 }, 'tooMany'],
    [{}, 'offline'],
    [{ status: 500, code: 'SOMETHING_NEW' }, 'unknown'],
  ])('maps %o to %s', (failure, key) => {
    expect(errorKey(failure)).toBe(key);
    expect(es.errors).toHaveProperty(key);
  });
});

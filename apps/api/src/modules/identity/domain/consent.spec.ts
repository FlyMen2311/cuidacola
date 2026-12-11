import { describe, expect, it } from 'vitest';
import { consentError, isValidName } from './consent.js';

describe('consentError', () => {
  it('accepts explicit consent from an adult', () => {
    expect(consentError({ acceptTerms: true, isAdult: true })).toBeNull();
  });

  it.each([undefined, false, 'true', 1])('rejects terms given as %s', (acceptTerms) => {
    expect(consentError({ acceptTerms, isAdult: true })).toBe('TERMS_NOT_ACCEPTED');
  });

  it('rejects someone who does not confirm being over 18', () => {
    expect(consentError({ acceptTerms: true })).toBe('NOT_ADULT');
  });
});

describe('isValidName', () => {
  it('accepts a normal name', () => {
    expect(isValidName(' Ana ')).toBe(true);
  });

  it.each(['', '   ', 'a'.repeat(61), 42, undefined])('rejects %o', (name) => {
    expect(isValidName(name)).toBe(false);
  });
});

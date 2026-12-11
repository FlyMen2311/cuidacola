/** Version of the terms and privacy policy a new account accepts. Bump when they change. */
export const TERMS_VERSION = '2026-12-11';

export interface SignUpConsent {
  acceptTerms?: unknown;
  isAdult?: unknown;
}

export const MAX_NAME_LENGTH = 60;

export function isValidName(name: unknown): boolean {
  if (typeof name !== 'string') return false;
  const length = name.trim().length;
  return length > 0 && length <= MAX_NAME_LENGTH;
}

export type ConsentError = 'TERMS_NOT_ACCEPTED' | 'NOT_ADULT';

/** Only an explicit `true` counts: a missing or truthy value is not consent. */
export function consentError({ acceptTerms, isAdult }: SignUpConsent): ConsentError | null {
  if (acceptTerms !== true) return 'TERMS_NOT_ACCEPTED';
  if (isAdult !== true) return 'NOT_ADULT';
  return null;
}

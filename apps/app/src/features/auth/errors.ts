export type AuthFailure = { code?: string; status?: number };

const byCode: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: 'credentials',
  EMAIL_NOT_VERIFIED: 'unverified',
  PASSWORD_COMPROMISED: 'compromised',
  PASSWORD_CHECK_UNAVAILABLE: 'passwordCheck',
  TERMS_NOT_ACCEPTED: 'acceptTerms',
  NOT_ADULT: 'isAdult',
  ACCOUNT_SUSPENDED: 'suspended',
};

/** Translation key under `errors` for a failed auth request. */
export function errorKey({ code, status }: AuthFailure): string {
  if (status === 429) return 'tooMany';
  // The request never got an answer.
  if (!status) return 'offline';
  return (code && byCode[code]) || 'unknown';
}

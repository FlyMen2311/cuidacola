import { describe, expect, it } from 'vitest';
import { safeLogUrl } from './safe-log-url.js';

describe('safeLogUrl', () => {
  it('drops the query string', () => {
    expect(safeLogUrl('/v1/auth/verify-email?token=secret')).toBe('/v1/auth/verify-email');
  });

  it('hides a reset token carried in the path', () => {
    expect(safeLogUrl('/v1/auth/reset-password/s3cret?callbackURL=x')).toBe(
      '/v1/auth/reset-password/[redacted]',
    );
  });

  it('leaves the reset endpoint itself readable', () => {
    expect(safeLogUrl('/v1/auth/reset-password')).toBe('/v1/auth/reset-password');
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';
import { env, parseEnv } from './env.js';

const local = {
  DATABASE_URL: 'postgres://cuidacola:cuidacola@db:5432/cuidacola',
  AUTH_SECRET: 'local-development-only-secret-change-me-please',
  S3_ACCESS_KEY: 'GK000000000000000000000000',
  S3_SECRET_KEY: '0000000000000000000000000000000000000000000000000000000000000000',
};

const production = {
  APP_ENV: 'production',
  DATABASE_URL: 'postgres://api:s3cret@db.example.eu:5432/cuidacola?sslmode=require',
  AUTH_SECRET: 'a-secret-made-up-for-these-tests-only',
  PUBLIC_API_URL: 'https://api.example.eu',
  WEB_ORIGINS: 'https://example.eu',
  SMTP_URL: 'smtps://user:pass@smtp.example.eu:465',
  MAIL_FROM: 'Cuidacola <hola@example.eu>',
  S3_ENDPOINT: 'https://s3.fr-par.example.eu',
  S3_REGION: 'fr-par',
  S3_ACCESS_KEY: 'made-up-access-key-for-tests',
  S3_SECRET_KEY: 'made-up-secret-key-for-tests-only',
  INTERNAL_API_KEY: 'a-long-random-value-0123456789abcdef',
  TRUST_PROXY: '1',
};

const refused = (source: Record<string, string | undefined>) => {
  try {
    parseEnv(source);
    return null;
  } catch (error) {
    return (error as Error).message;
  }
};

describe('configuration', () => {
  it('lets the local stack start as it is, with the sample values', () => {
    expect(parseEnv(local).APP_ENV).toBe('local');
  });

  it('accepts a complete production configuration', () => {
    expect(refused(production)).toBeNull();
  });

  it.each([
    ['PUBLIC_API_URL', 'http://localhost:3000'],
    ['PUBLIC_API_URL', 'http://api.example.eu'],
    ['WEB_ORIGINS', 'https://example.eu,http://localhost:8080'],
    ['AUTH_SECRET', 'local-development-only-secret-change-me-please'],
    ['SMTP_URL', 'smtp://mail:1025'],
    ['MAIL_FROM', 'Cuidacola <hola@cuidacola.local>'],
    ['S3_ENDPOINT', 'http://storage:3900'],
    ['S3_ACCESS_KEY', 'GK000000000000000000000000'],
    ['S3_SECRET_KEY', '0000000000000000000000000000000000000000000000000000000000000000'],
    ['INTERNAL_API_KEY', ''],
    ['TRUST_PROXY', ''],
    ['TRUST_PROXY', '0'],
    ['API_RATE_LIMIT', 'false'],
    ['AUTH_RATE_LIMIT', 'false'],
    ['PASSWORD_BREACH_CHECK', 'false'],
    ['ERASURE_LEDGER', 'false'],
    ['EXTRA_TRUSTED_ORIGINS', 'exp://192.168.1.5:8081'],
    ['GOOGLE_CLIENT_ID', 'only-the-id.apps.googleusercontent.com'],
  ])('refuses production with %s set to %j', (key, value) => {
    const message = refused({ ...production, [key]: value });
    expect(message).toMatch(new RegExp(key));
  });

  it('says everything that is wrong at once, so it is not found one restart at a time', () => {
    const message = refused({
      ...production,
      PUBLIC_API_URL: 'http://localhost:3000',
      TRUST_PROXY: '',
    });
    expect(message).toMatch(/PUBLIC_API_URL/);
    expect(message).toMatch(/TRUST_PROXY/);
  });

  it('does not ask for any of this outside production', () => {
    expect(
      refused({ ...local, TRUST_PROXY: '', API_RATE_LIMIT: 'false', INTERNAL_API_KEY: '' }),
    ).toBeNull();
  });
});

const base = {
  DATABASE_URL: 'postgres://u:p@localhost:5432/db',
  AUTH_SECRET: 'x'.repeat(32),
  S3_ACCESS_KEY: 'a',
  S3_SECRET_KEY: 'b',
};

function setup(extra: Record<string, string>) {
  for (const [key, value] of Object.entries({ ...base, ...extra })) vi.stubEnv(key, value);
}

describe('Stripe configuration', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('is optional, so payments stay simulated', () => {
    setup({ STRIPE_SECRET_KEY: '', STRIPE_WEBHOOK_SECRET: '' });
    expect(env().STRIPE_SECRET_KEY).toBeUndefined();
    expect(env().STRIPE_WEBHOOK_SECRET).toBeUndefined();
  });

  it('accepts a sandbox key and a webhook secret', () => {
    setup({ STRIPE_SECRET_KEY: 'sk_test_abc', STRIPE_WEBHOOK_SECRET: 'whsec_abc' });
    expect(env().STRIPE_SECRET_KEY).toBe('sk_test_abc');
    expect(env().STRIPE_WEBHOOK_SECRET).toBe('whsec_abc');
  });

  it('refuses a live key, which would move real money', () => {
    setup({ STRIPE_SECRET_KEY: 'sk_live_abc' });
    expect(() => env()).toThrow();
  });

  it('refuses the publishable key in place of the secret one', () => {
    setup({ STRIPE_SECRET_KEY: 'pk_test_abc' });
    expect(() => env()).toThrow();
  });
});

import { z } from 'zod';
import { parseTrustProxy } from './trust-proxy.js';

const list = z
  .string()
  .transform((value) => value.split(',').map((item) => item.trim()))
  .pipe(z.array(z.string().min(1)).min(1));

// Compose passes an unset variable as an empty string, which means "not configured".
const optionalKey = (prefix: string) =>
  z
    .string()
    .trim()
    .transform((value) => value || undefined)
    .pipe(z.string().startsWith(prefix).optional())
    .optional();

const schema = z.object({
  // `NODE_ENV` is `production` in the local Docker image too, so it cannot tell where this runs. This does:
  // only `production` turns on the checks at the end of this file.
  APP_ENV: z.enum(['local', 'production']).default('local'),
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.url(),
  // No default on purpose: a guessable secret would let anyone forge sessions.
  AUTH_SECRET: z.string().min(32),
  PUBLIC_API_URL: z.url().default('http://localhost:3000'),
  WEB_ORIGINS: list.default(['http://localhost:8080', 'http://localhost:8081']),
  // Development only, e.g. `exp://` for Expo Go.
  EXTRA_TRUSTED_ORIGINS: list.optional(),
  SMTP_URL: z.url().default('smtp://localhost:1025'),
  MAIL_FROM: z.string().default('Cuidacola <hola@cuidacola.local>'),
  PASSWORD_BREACH_CHECK: z.stringbool().default(true),
  // Keeps who was erased in the object store, so a restored copy of the database can erase them again.
  // Only machines with no object store turn it off (the tests); production refuses that.
  ERASURE_LEDGER: z.stringbool().default(true),
  // The daily sweep of the files nobody uses (spec 021): counting only until someone has seen what it would delete.
  PHOTO_SWEEP: z.enum(['off', 'dry-run', 'on']).default('dry-run'),
  // Any S3-compatible store keeps the photos.
  S3_ENDPOINT: z.url().default('http://localhost:3900'),
  S3_REGION: z.string().default('garage'),
  S3_BUCKET: z.string().default('cuidacola'),
  S3_ACCESS_KEY: z.string().min(1),
  S3_SECRET_KEY: z.string().min(1),
  // Sign in with Google is offered only when both are set and not empty (empty comes from compose).
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  // How far to trust `X-Forwarded-For`: false, true, a number of proxies, or their addresses/ranges.
  // Off by default; set it to what sits in front of the API, or every client looks like the proxy.
  TRUST_PROXY: z.string().optional(),
  // Limits requests per address on the whole API (not only sign-in). Same switch rule as below.
  // Shared with the web server, which renders public pages by calling the API from one address: with
  // this key in `x-internal-key` those calls are not counted against that one address.
  // Compose passes an empty value when it is not set.
  INTERNAL_API_KEY: z.union([z.literal(''), z.string().min(16)]).optional(),
  API_RATE_LIMIT: z.stringbool().default(true),
  API_RATE_LIMIT_PER_MINUTE: z.coerce.number().int().min(1).default(300),
  // Without a secret key, payments use the simulated gateway. Only sandbox keys are accepted
  // until spec 012: a live key would move real money.
  STRIPE_SECRET_KEY: optionalKey('sk_test_'),
  // Signs the notices Stripe sends; from `stripe listen` locally.
  STRIPE_WEBHOOK_SECRET: optionalKey('whsec_'),
  // Only the browser journeys turn this off: they sign in many times from one address.
  AUTH_RATE_LIMIT: z.stringbool().default(true),
});

/** Where a value points at the developer's machine or at a stack that only exists in compose. */
const isLocalHost = (value: string) => {
  try {
    const host = new URL(value).hostname;
    return (
      ['localhost', '127.0.0.1', '::1', '[::1]', '0.0.0.0', 'mail', 'storage', 'db'].includes(
        host,
      ) ||
      host.endsWith('.local') ||
      host.endsWith('.localhost')
    );
  } catch {
    return true;
  }
};

/**
 * A server that starts with a sample secret, an address of the developer's machine, or a protection
 * switched off is worse than one that does not start: nobody notices until it is used (spec 012, FR-002).
 */
const productionProblems = (config: z.infer<typeof schema>) => {
  const problems: [string, string][] = [];
  const need = (key: string, ok: boolean, why: string) => {
    if (!ok) problems.push([key, why]);
  };
  const secure = (value: string) => value.startsWith('https://') && !isLocalHost(value);

  need(
    'PUBLIC_API_URL',
    secure(config.PUBLIC_API_URL),
    'must be the public https address of the API',
  );
  need(
    'WEB_ORIGINS',
    config.WEB_ORIGINS.every(secure),
    'every origin must be a public https address',
  );
  need(
    'AUTH_SECRET',
    !/local-development|change-me/i.test(config.AUTH_SECRET),
    'is the sample value; generate one with `openssl rand -base64 48`',
  );
  need('SMTP_URL', !isLocalHost(config.SMTP_URL), 'points at a local mail catcher');
  need(
    'MAIL_FROM',
    !/\.local>?$/.test(config.MAIL_FROM.trim()),
    'is a sample sender, not one of your domain',
  );
  need('S3_ENDPOINT', secure(config.S3_ENDPOINT), 'must be the https address of the object store');
  need('S3_ACCESS_KEY', !/^(GK)?0+$/.test(config.S3_ACCESS_KEY), 'is the sample key');
  need('S3_SECRET_KEY', !/^0+$/.test(config.S3_SECRET_KEY), 'is the sample key');
  need(
    'INTERNAL_API_KEY',
    (config.INTERNAL_API_KEY ?? '').length >= 16,
    'is needed, or the pages the web renders are counted against one address',
  );
  need(
    'TRUST_PROXY',
    parseTrustProxy(config.TRUST_PROXY) !== false,
    'must say what sits in front of the API',
  );
  need('API_RATE_LIMIT', config.API_RATE_LIMIT, 'must be on');
  need('AUTH_RATE_LIMIT', config.AUTH_RATE_LIMIT, 'must be on');
  need('PASSWORD_BREACH_CHECK', config.PASSWORD_BREACH_CHECK, 'must be on');
  need(
    'ERASURE_LEDGER',
    config.ERASURE_LEDGER,
    'must be on: without it an account erased after a backup comes back with the restore',
  );
  need(
    'EXTRA_TRUSTED_ORIGINS',
    config.EXTRA_TRUSTED_ORIGINS === undefined,
    'is for development only',
  );
  need(
    'GOOGLE_CLIENT_ID',
    Boolean(config.GOOGLE_CLIENT_ID) === Boolean(config.GOOGLE_CLIENT_SECRET),
    'and GOOGLE_CLIENT_SECRET go together: set both or neither',
  );
  return problems;
};

export type Env = z.infer<typeof schema>;

export const parseEnv = (source: NodeJS.ProcessEnv | Record<string, string | undefined>): Env => {
  const config = schema.parse(source);
  if (config.APP_ENV !== 'production') return config;
  const problems = productionProblems(config);
  if (problems.length > 0) {
    throw new Error(
      `Production configuration refused:\n${problems.map(([key, why]) => `  - ${key} ${why}`).join('\n')}`,
    );
  }
  return config;
};

export const env = (): Env => parseEnv(process.env);

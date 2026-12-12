import { z } from 'zod';

const list = z
  .string()
  .transform((value) => value.split(',').map((item) => item.trim()))
  .pipe(z.array(z.string().min(1)).min(1));

const schema = z.object({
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
  // Any S3-compatible store keeps the photos.
  S3_ENDPOINT: z.url().default('http://localhost:3900'),
  S3_REGION: z.string().default('garage'),
  S3_BUCKET: z.string().default('cuidacola'),
  S3_ACCESS_KEY: z.string().min(1),
  S3_SECRET_KEY: z.string().min(1),
  // Sign in with Google is offered only when both are set and not empty (empty comes from compose).
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  // Only the browser journeys turn this off: they sign in many times from one address.
  AUTH_RATE_LIMIT: z.stringbool().default(true),
});

export type Env = z.infer<typeof schema>;

export const env = (): Env => schema.parse(process.env);

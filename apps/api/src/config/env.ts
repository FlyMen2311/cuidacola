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
  // Only the browser journeys turn this off: they sign in many times from one address.
  AUTH_RATE_LIMIT: z.stringbool().default(true),
});

export type Env = z.infer<typeof schema>;

export const env = (): Env => schema.parse(process.env);

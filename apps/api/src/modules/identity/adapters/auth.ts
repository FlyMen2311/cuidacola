import { expo } from '@better-auth/expo';
import { Logger } from '@nestjs/common';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { and, eq } from 'drizzle-orm';
import type { Env } from '../../../config/env.js';
import type { Database } from '../../../database/database.module.js';
import * as schema from '../../../database/schema.js';
import { suspendedNow } from '../../../database/suspension.js';
import {
  existingAccountMail,
  resetPasswordMail,
  verificationMail,
} from '../application/account-mails.js';
import type { Mail, Mailer } from '../application/mailer.port.js';
import { consentError, isValidName, TERMS_VERSION } from '../domain/consent.js';
import { isBreached } from './breached-password.js';

export const AUTH_PATH = '/v1/auth';
/** Set by our HTTP adapter from the socket, never trusted from the client. */
export const CLIENT_IP_HEADER = 'x-client-ip';

const HOUR = 60 * 60;
const strict = { window: 60, max: 5 };
/** Where a new password is chosen, and the field it comes in. */
const NEW_PASSWORD: Record<string, string> = {
  '/sign-up/email': 'password',
  '/reset-password': 'newPassword',
  '/change-password': 'newPassword',
};

async function refuseBreached(password: string): Promise<void> {
  const breached = await isBreached(password).catch((error: Error) => {
    new Logger('Passwords').warn(`Not checked: ${error.message}`);
    const code = 'PASSWORD_CHECK_UNAVAILABLE';
    throw new APIError('SERVICE_UNAVAILABLE', { code, message: code });
  });
  if (breached) {
    const code = 'PASSWORD_COMPROMISED';
    throw new APIError('BAD_REQUEST', { code, message: code });
  }
}

export function createAuth(config: Env, db: Database, mailer: Mailer) {
  const logger = new Logger('Mail');
  // Not awaited: response time must not reveal whether an address has an account.
  const post = (mail: Mail) => {
    mailer.send(mail).catch((error: Error) => logger.error(`Mail not sent: ${error.message}`));
  };

  return betterAuth({
    appName: 'Cuidacola',
    baseURL: config.PUBLIC_API_URL,
    basePath: AUTH_PATH,
    secret: config.AUTH_SECRET,
    trustedOrigins: [
      ...config.WEB_ORIGINS,
      'cuidacola://',
      ...(config.EXTRA_TRUSTED_ORIGINS ?? []),
    ],
    database: drizzleAdapter(db, { provider: 'pg', schema }),
    user: {
      additionalFields: {
        termsVersion: { type: 'string', input: false, returned: false, required: false },
        termsAcceptedAt: { type: 'date', input: false, returned: true, required: false },
        adultConfirmedAt: { type: 'date', input: false, returned: false, required: false },
      },
    },
    socialProviders:
      config.GOOGLE_CLIENT_ID && config.GOOGLE_CLIENT_SECRET
        ? {
            google: {
              clientId: config.GOOGLE_CLIENT_ID,
              clientSecret: config.GOOGLE_CLIENT_SECRET,
              // Always show the account chooser: on a shared device nobody gets in by accident.
              prompt: 'select_account',
            },
          }
        : {},
    // An existing account is joined only if its email is verified (the default), so nobody can
    // register someone else's address with a password and wait for them to arrive with Google.
    account: { accountLinking: { enabled: true, requireLocalEmailVerified: true } },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      requireEmailVerification: true,
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: HOUR,
      sendResetPassword: async ({ user, url }) => post(resetPasswordMail(user.email, url)),
      onExistingUserSignUp: async ({ user }) =>
        post(existingAccountMail(user.email, config.WEB_ORIGINS[0] ?? '')),
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      expiresIn: HOUR,
      sendVerificationEmail: async ({ user, url }) => post(verificationMail(user.email, url)),
    },
    rateLimit: {
      enabled: config.AUTH_RATE_LIMIT,
      // In the database, not in memory: it survives a restart and is shared by every copy of the API.
      storage: 'database',
      window: 60,
      max: 100,
      customRules: {
        '/sign-in/email': strict,
        '/sign-up/email': strict,
        '/request-password-reset': strict,
        '/send-verification-email': strict,
      },
    },
    // Library endpoints no spec uses yet. Profile changes will go through our own API.
    disabledPaths: ['/update-user', '/change-email', '/delete-user'],
    advanced: { ipAddress: { ipAddressHeaders: [CLIENT_IP_HEADER] } },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path === '/sign-up/email') {
          const code = consentError(ctx.body ?? {});
          if (code) throw new APIError('UNPROCESSABLE_ENTITY', { code, message: code });
          if (!isValidName(ctx.body?.name)) {
            throw new APIError('UNPROCESSABLE_ENTITY', {
              code: 'INVALID_NAME',
              message: 'INVALID_NAME',
            });
          }
        }
        const password = ctx.body?.[NEW_PASSWORD[ctx.path] ?? ''];
        if (config.PASSWORD_BREACH_CHECK && typeof password === 'string') {
          await refuseBreached(password);
        }
      }),
      // Sign-in takes a callbackURL only for the verification email it may have to resend.
      // The library also turns it into a redirect: a reload on the web, and on phones the
      // browser opening on top of the app. The app moves to the next screen by itself.
      after: createAuthMiddleware(async (ctx) => {
        const result = ctx.context.returned as { redirect?: boolean; url?: string } | undefined;
        if (ctx.path !== '/sign-in/email' || !result?.redirect) return;
        const { url: _, ...rest } = result;
        return ctx.json({ ...rest, redirect: false });
      }),
    },
    databaseHooks: {
      session: {
        create: {
          // Whoever is suspended cannot come in, however they try (password or Google).
          before: async (opened) => {
            const [found] = await db
              .select({ id: schema.user.id })
              .from(schema.user)
              .where(and(eq(schema.user.id, opened.userId), suspendedNow(schema.user.id)));
            if (found) {
              const code = 'ACCOUNT_SUSPENDED';
              throw new APIError('FORBIDDEN', { code, message: code });
            }
          },
        },
      },
      user: {
        create: {
          before: async (user, context) => {
            const now = new Date();
            // The email form refused the sign-up without consent already. With Google nobody has
            // consented yet: the account is made without it and asks for it on first use.
            const consented = context?.path === '/sign-up/email';
            return {
              data: {
                ...user,
                // Never an arbitrary URL from the client: photos get their own upload (task T015).
                image: null,
                termsVersion: consented ? TERMS_VERSION : null,
                termsAcceptedAt: consented ? now : null,
                adultConfirmedAt: consented ? now : null,
              },
            };
          },
        },
      },
    },
    plugins: [expo()],
  });
}

export type Auth = ReturnType<typeof createAuth>;

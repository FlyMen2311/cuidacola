import { expoClient } from '@better-auth/expo/client';
import { createAuthClient } from 'better-auth/react';
import * as Crypto from 'expo-crypto';
import * as Linking from 'expo-linking';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { secureStore } from './secure-store';
import { rememberPendingLink, renewPendingLink } from './session-link';

export const authClient = createAuthClient({
  baseURL: process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000',
  basePath: '/v1/auth',
  // The browser keeps the session in an HttpOnly cookie; phones need the secure store.
  plugins:
    Platform.OS === 'web'
      ? []
      : [expoClient({ scheme: 'cuidacola', storagePrefix: 'cuidacola', storage: SecureStore })],
});

/** Absolute link back into the app, for the emails the server sends. */
export const appLink = (path: string) => Linking.createURL(path);

/** The session cookie to send by hand on phones; browsers attach their own. */
export async function sessionCookie(): Promise<string | undefined> {
  // The method only exists where the Expo plugin is installed, which the types cannot express.
  const native = authClient as unknown as { getCookie?: () => Promise<string> };
  return native.getCookie?.();
}

export type Intent = 'sitter' | undefined;

/** Where the link of the confirmation email comes back to. */
export async function confirmationLink(intent?: Intent, next?: string): Promise<string> {
  const query: string[] = intent ? [`intent=${intent}`] : [];
  if (next) query.push(`next=${encodeURIComponent(next)}`);
  if (Platform.OS !== 'web') {
    // The link of the email brings the session back into this app only with this code (session-link.ts).
    // If it cannot be kept, signing up still works; the person just signs in by hand afterwards.
    const code = Crypto.randomUUID();
    const kept = await rememberPendingLink(secureStore, code, Date.now()).then(
      () => true,
      () => false,
    );
    if (kept) query.push(`code=${code}`);
  }
  return appLink(query.length ? `/account?${query.join('&')}` : '/account');
}

export function signUp(
  values: {
    name: string;
    email: string;
    password: string;
    isAdult: boolean;
    acceptTerms: boolean;
  },
  callbackURL: string,
) {
  // The server also requires the consent flags, which the client types do not know about.
  const body = { ...values, callbackURL };
  return authClient.signUp.email(body);
}

/** Sends the confirmation again, with the link it had. The answer is the same whoever has the address. */
export async function resendConfirmation(email: string, callbackURL: string) {
  if (Platform.OS !== 'web') {
    await renewPendingLink(secureStore, callbackURL, Date.now()).catch(() => undefined);
  }
  return authClient.sendVerificationEmail({ email, callbackURL });
}

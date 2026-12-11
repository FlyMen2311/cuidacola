import { expoClient } from '@better-auth/expo/client';
import { createAuthClient } from 'better-auth/react';
import * as Linking from 'expo-linking';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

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

export function signUp(
  values: {
    name: string;
    email: string;
    password: string;
    isAdult: boolean;
    acceptTerms: boolean;
  },
  intent?: Intent,
) {
  // The server also requires the consent flags, which the client types do not know about.
  const callbackURL = appLink(intent ? `/account?intent=${intent}` : '/account');
  const body = { ...values, callbackURL };
  return authClient.signUp.email(body);
}

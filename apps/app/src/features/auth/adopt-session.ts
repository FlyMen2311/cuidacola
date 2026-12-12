import { getSetCookie } from '@better-auth/expo/client';
import * as SecureStore from 'expo-secure-store';

import { authClient } from './client';
import { secureStore } from './secure-store';
import { adoptSessionLink } from './session-link';

/** Where the Better Auth client keeps its cookie (`storagePrefix` in `client.ts`). */
const COOKIE_KEY = 'cuidacola_cookie';

/** For an incoming link: keeps the session it carries, if it is ours, and says where to go. */
export const adoptIncomingLink = (link: string) =>
  adoptSessionLink(link, {
    store: secureStore,
    now: Date.now,
    keepCookie: async (cookie) => {
      const current = await SecureStore.getItemAsync(COOKIE_KEY);
      await SecureStore.setItemAsync(COOKIE_KEY, getSetCookie(cookie, current ?? undefined));
      // Whoever is watching the session (every signed-in screen) asks again.
      authClient.$store.notify('$sessionSignal');
    },
  });

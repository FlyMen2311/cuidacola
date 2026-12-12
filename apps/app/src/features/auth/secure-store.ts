import * as SecureStore from 'expo-secure-store';

import type { LinkStore } from './session-link';

export const secureStore: LinkStore = {
  get: (key) => SecureStore.getItemAsync(key),
  set: (key, value) => SecureStore.setItemAsync(key, value),
  remove: (key) => SecureStore.deleteItemAsync(key),
};

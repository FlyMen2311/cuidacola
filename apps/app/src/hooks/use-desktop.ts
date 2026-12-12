import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

/** The `lg` breakpoint of `packages/design-tokens/theme.css`. */
const QUERY = '(min-width: 1024px)';

const subscribe = (notify: () => void) => {
  const query = window.matchMedia(QUERY);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
};

/**
 * Whether the browser is as wide as a desktop (spec 014). Layout is done with `lg:` classes, which
 * need no JavaScript; this is only for what has to be mounted or not, like the map next to the
 * list. It is false on phones and while the browser takes over the pre-rendered page.
 */
export function useDesktop(): boolean {
  return useSyncExternalStore(
    Platform.OS === 'web' ? subscribe : () => () => {},
    () => (Platform.OS === 'web' ? window.matchMedia(QUERY).matches : false),
    () => false,
  );
}

import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

/**
 * False while the browser takes over the pre-rendered page, true from then on (and always
 * true on phones). The export knows nothing about the query string, so anything that
 * depends on it has to wait for this, or the two renders will not match.
 */
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

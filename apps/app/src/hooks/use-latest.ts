import { useCallback, useRef } from 'react';

/**
 * Reads of the same thing can overlap, and an old one can arrive last: it would bring back what is no longer
 * true. `begin()` before reading gives a function to ask when the answer is here: false when a newer one was
 * already shown. One that is still on its way takes nothing away: on a slow connection nothing would ever show.
 */
export function inOrder() {
  let begun = 0;
  let shown = 0;
  return () => {
    begun += 1;
    const mine = begun;
    return () => {
      if (mine < shown) return false;
      shown = mine;
      return true;
    };
  };
}

export function useLatest() {
  const order = useRef<ReturnType<typeof inOrder> | null>(null);
  return useCallback(() => {
    order.current ??= inOrder();
    return order.current();
  }, []);
}

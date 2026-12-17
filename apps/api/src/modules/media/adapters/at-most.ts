/** Runs what it is given, never more than `places` at once; the rest wait for their turn. */
export function atMost(places: number) {
  let free = places;
  const waiting: (() => void)[] = [];
  return async <Made>(work: () => Promise<Made>): Promise<Made> => {
    if (free > 0) free -= 1;
    else await new Promise<void>((turn) => waiting.push(turn));
    try {
      return await work();
    } finally {
      // Straight to the next one, so that nobody who arrives now gets in before.
      const next = waiting.shift();
      if (next) next();
      else free += 1;
    }
  };
}

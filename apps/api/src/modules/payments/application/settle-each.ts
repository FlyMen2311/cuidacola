/**
 * Settles each booking on its own: one that the gateway refuses, now or for ever, must not leave the
 * others unpaid. What failed is told at the end, with the booking it was, and is tried again at the next round.
 */
export async function settleEach<T>(
  items: T[],
  bookingId: (item: T) => string,
  settle: (item: T) => Promise<boolean>,
): Promise<number> {
  let done = 0;
  const failed: Error[] = [];
  for (const item of items) {
    try {
      if (await settle(item)) done++;
    } catch (cause) {
      failed.push(new Error(`Booking ${bookingId(item)} could not be settled`, { cause }));
    }
  }
  if (failed.length > 0) throw new AggregateError(failed, `${failed.length} not settled`);
  return done;
}

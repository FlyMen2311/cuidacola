/** "18 €", "9,50 €" (with a non-breaking space, so the sign never wraps alone). */
export const euros = (cents: number) => `${typed(cents)}\u00a0€`;

/** The same amount as someone would type it in a field. */
export const typed = (cents: number) =>
  (cents / 100).toFixed(cents % 100 ? 2 : 0).replace('.', ',');

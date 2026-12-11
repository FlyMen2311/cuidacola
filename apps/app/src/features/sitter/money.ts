/** "18 €", "9,50 €". */
export const euros = (cents: number) => `${typed(cents)} €`;

/** The same amount as someone would type it in a field. */
export const typed = (cents: number) =>
  (cents / 100).toFixed(cents % 100 ? 2 : 0).replace('.', ',');

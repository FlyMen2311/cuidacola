/** How much the page covers of the header: the `-mt-7` of its rounded top. */
const OVERLAP = 28;

/**
 * Whether the dark header is still behind the clock of the phone, or the page has scrolled over it.
 * A header that has not been measured yet is at the top.
 */
export function underHeader({
  scrolled,
  header,
  inset,
}: {
  scrolled: number;
  header: number;
  inset: number;
}): boolean {
  return header === 0 || header - OVERLAP - scrolled > inset / 2;
}

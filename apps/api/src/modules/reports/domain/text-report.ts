/*
 * What the reports of published texts have in common, whatever text it is. The reports of `report.ts`
 * are something else: they are about a person, and only from a booking (spec 011).
 */

/** Who reports: someone with an account, or anyone else by name and email (spec 016, FR-010). */
export type Reporter = { userId: string } | { name: string; email: string };
export const MAX_REPORT_DETAILS = 1000;

/** Long enough to say what was seen and why; the author and whoever reported it read it. */
export const MIN_REASON = 20;

/** What we promise: every report is decided within this time. */
export const DECISION_HOURS = 48;
export const isOverdue = (reportedAt: Date, now: Date): boolean =>
  now.getTime() - reportedAt.getTime() > DECISION_HOURS * 60 * 60 * 1000;

/** How long we keep the name and email of who reported without an account, once it is decided (FR-017). */
export const CONTACT_MONTHS = 6;

const RECENT_MS = 5 * 60 * 1000;

/** Whoever deletes an account must have just proved who they are, not merely left it open. */
export function isRecentSignIn(signedInAt: Date, now: Date): boolean {
  return now.getTime() - signedInAt.getTime() <= RECENT_MS;
}

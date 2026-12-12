import { adoptIncomingLink } from '../features/auth/adopt-session';

/**
 * Runs for every address that opens the app. The one of the verification email brings the session
 * along; it is kept here, before any screen asks whether someone is signed in, and the screen is
 * opened without it.
 */
export async function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    return await adoptIncomingLink(path);
  } catch {
    // Better to open the app signed out than not to open it.
    return path;
  }
}

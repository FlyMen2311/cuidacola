import { createHash } from 'node:crypto';

export const RANGE_URL = 'https://api.pwnedpasswords.com/range/';
const ATTEMPTS = 2;

/**
 * Whether the password shows up in a known leak (Have I Been Pwned). Only the first five
 * characters of its hash leave the server. Throws when the service does not answer in time:
 * an unchecked password is not accepted, and nobody is left waiting for ever.
 */
export async function isBreached(password: string, timeoutMs = 3000): Promise<boolean> {
  const hash = createHash('sha1').update(password).digest('hex').toUpperCase();
  const suffix = hash.slice(5);

  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(`${RANGE_URL}${hash.slice(0, 5)}`, {
        // Padding hides how many results a prefix has; padded lines have a count of zero.
        headers: { 'add-padding': 'true', 'user-agent': 'cuidacola' },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) throw new Error(`Breached password service: ${response.status}`);
      return (await response.text()).split('\n').some((line) => {
        const [found, times] = line.trim().split(':');
        return found === suffix && Number(times) > 0;
      });
    } catch (error) {
      if (attempt === ATTEMPTS) throw error;
    }
  }
}

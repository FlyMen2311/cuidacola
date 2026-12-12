import { blockedPeople, blockOther, unblockPerson } from '@cuidacola/api-client';

import { request } from '../profile/api';

/** The ones that answer with no content: the answer is whether it went through. */
async function done(
  call: () => Promise<{ response?: Response }>,
): Promise<'done' | 'offline' | 'unknown'> {
  try {
    const { response } = await call();
    if (!response) return 'offline';
    return response.ok ? 'done' : 'unknown';
  } catch {
    return 'offline';
  }
}

/** From a booking of theirs, which is how they know the other person. */
export const block = (bookingId: string) => done(() => blockOther({ path: { id: bookingId } }));
export const unblock = (id: string) => done(() => unblockPerson({ path: { id } }));
export const fetchBlocked = () => request(() => blockedPeople());

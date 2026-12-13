import type { PhotoLibrary } from '../../media/application/photo-library.js';
import type { AccountStore } from './account-store.port.js';
import type { ErasureLedger } from './erasure-ledger.port.js';

/**
 * After restoring a backup: erases again whoever was erased since it was made and the restore brought back.
 * It does not ask for money or bookings to be settled: that was decided when they asked, and what the law
 * requires is kept exactly as in the first erasure. Safe to run twice.
 */
export async function reapplyErasures(deps: {
  ledger: ErasureLedger;
  store: Pick<AccountStore, 'exists' | 'erase'>;
  photos: Pick<PhotoLibrary, 'discard'>;
}): Promise<{ recorded: number; erasedAgain: number }> {
  const ids = await deps.ledger.all();
  let erasedAgain = 0;
  for (const id of ids) {
    if (!(await deps.store.exists(id))) continue;
    const { photoKeys } = await deps.store.erase(id);
    await deps.photos.discard(...photoKeys);
    erasedAgain += 1;
  }
  return { recorded: ids.length, erasedAgain };
}

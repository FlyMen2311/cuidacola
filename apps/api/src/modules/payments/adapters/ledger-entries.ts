import type { Database } from '../../../database/database.module.js';
import { ledgerEntry } from '../../../database/schema.js';
import type { Entry } from '../domain/ledger.js';

/** The database, or a transaction of it: entries go in the same one as the change of the payment. */
type Writer = Pick<Database, 'insert'>;

/**
 * Writes entries of the ledger (spec 022). One already written, the same movement again, is left as it is: the
 * database keeps each movement of a charge once.
 */
export async function writeEntries(db: Writer, entries: Entry[]): Promise<void> {
  if (entries.length === 0) return;
  await db
    .insert(ledgerEntry)
    .values(entries.map((one) => ({ id: crypto.randomUUID(), ...one })))
    .onConflictDoNothing();
}

import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import { env } from '../config/env.js';
import { S3PhotoStorage } from '../modules/media/adapters/s3-photo-storage.js';
import { DrizzleAccountStore } from '../modules/profiles/adapters/drizzle-account-store.js';
import { S3ErasureLedger } from '../modules/profiles/adapters/s3-erasure-ledger.js';
import { reapplyErasures } from '../modules/profiles/application/reapply-erasures.js';
import * as schema from './schema.js';

/**
 * Run it after restoring a backup of the database (docs/copias.md): it erases again whoever was erased
 * since the backup was made. `DATABASE_URL` is the restored database.
 */
const config = env();
if (!config.ERASURE_LEDGER) throw new Error('ERASURE_LEDGER is off: there is no ledger to read');

const pool = new pg.Pool({ connectionString: config.DATABASE_URL });
const storage = new S3PhotoStorage();
try {
  const result = await reapplyErasures({
    ledger: new S3ErasureLedger(),
    store: new DrizzleAccountStore(drizzle(pool, { schema })),
    photos: {
      discard: async (...keys) => {
        for (const key of keys) {
          if (!key) continue;
          await storage
            .delete(key)
            .catch((error: Error) => console.error(`Photo ${key} not deleted: ${error.message}`));
        }
      },
    },
  });
  console.log(
    `Erasures: ${result.recorded} on the ledger, ${result.erasedAgain} made again in this database`,
  );
} finally {
  await pool.end();
}

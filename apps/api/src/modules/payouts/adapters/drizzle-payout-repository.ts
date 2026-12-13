import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { DATABASE, type Database } from '../../../database/database.module.js';
import { payoutAccount } from '../../../database/schema.js';
import { PayoutRepository } from '../application/payout-repository.port.js';

@Injectable()
export class DrizzlePayoutRepository extends PayoutRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {
    super();
  }

  async find(userId: string) {
    const [row] = await this.db
      .select({ stripeAccountId: payoutAccount.stripeAccountId, active: payoutAccount.active })
      .from(payoutAccount)
      .where(eq(payoutAccount.userId, userId));
    return row ?? null;
  }

  async add(userId: string, stripeAccountId: string) {
    await this.db.insert(payoutAccount).values({ userId, stripeAccountId }).onConflictDoNothing();
  }

  async setActive(userId: string, active: boolean) {
    await this.db
      .update(payoutAccount)
      .set({ active, updatedAt: new Date() })
      .where(eq(payoutAccount.userId, userId));
  }
}

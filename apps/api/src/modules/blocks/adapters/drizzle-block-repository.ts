import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, or } from 'drizzle-orm';
import { DATABASE, type Database } from '../../../database/database.module.js';
import { block, profile, user } from '../../../database/schema.js';
import { type BlockedPerson, BlockRepository } from '../application/block-repository.port.js';

@Injectable()
export class DrizzleBlockRepository extends BlockRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {
    super();
  }

  async add(blockerId: string, blockedId: string): Promise<'ADDED' | 'NOT_FOUND'> {
    const [found] = await this.db.select({ id: user.id }).from(user).where(eq(user.id, blockedId));
    if (!found) return 'NOT_FOUND';
    await this.db
      .insert(block)
      .values({ id: crypto.randomUUID(), blockerId, blockedId })
      .onConflictDoNothing();
    return 'ADDED';
  }

  async remove(blockerId: string, id: string): Promise<void> {
    await this.db.delete(block).where(and(eq(block.blockerId, blockerId), eq(block.id, id)));
  }

  async list(blockerId: string): Promise<BlockedPerson[]> {
    const rows = await this.db
      .select({
        id: block.id,
        firstName: profile.firstName,
        lastName: profile.lastName,
        name: user.name,
        blockedAt: block.createdAt,
      })
      .from(block)
      .innerJoin(user, eq(user.id, block.blockedId))
      .leftJoin(profile, eq(profile.userId, block.blockedId))
      .where(eq(block.blockerId, blockerId))
      .orderBy(desc(block.createdAt));
    // Only the first name and the initial, as everywhere else.
    return rows.map(({ firstName, lastName, name, ...rest }) => ({
      ...rest,
      name: firstName ? `${firstName} ${lastName?.charAt(0) ?? ''}.`.replace(' .', '') : name,
    }));
  }

  async between(a: string, b: string): Promise<boolean> {
    const rows = await this.db
      .select({ at: block.createdAt })
      .from(block)
      .where(
        or(
          and(eq(block.blockerId, a), eq(block.blockedId, b)),
          and(eq(block.blockerId, b), eq(block.blockedId, a)),
        ),
      )
      .limit(1);
    return rows.length > 0;
  }
}

import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, eq, sql } from 'drizzle-orm';
import { DATABASE, type Database } from '../../../database/database.module.js';
import { pet, user } from '../../../database/schema.js';
import { PetRepository } from '../application/pet-repository.port.js';
import type { Pet, PetData } from '../domain/pet.js';
import { petColumns, toPet } from './pet-columns.js';

const own = (ownerId: string, id: string) => and(eq(pet.userId, ownerId), eq(pet.id, id));

@Injectable()
export class DrizzlePetRepository extends PetRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {
    super();
  }

  async list(ownerId: string): Promise<Pet[]> {
    const rows = await this.db
      .select(petColumns)
      .from(pet)
      .where(eq(pet.userId, ownerId))
      .orderBy(asc(pet.createdAt), asc(pet.id));
    return rows.map(toPet);
  }

  add(ownerId: string, data: PetData, limit: number): Promise<Pet | null> {
    return this.db.transaction(async (tx) => {
      // The owner is locked so that parallel requests cannot all slip under the limit.
      await tx.select({ id: user.id }).from(user).where(eq(user.id, ownerId)).for('update');
      const [had] = await tx.select({ total: count() }).from(pet).where(eq(pet.userId, ownerId));
      if ((had?.total ?? 0) >= limit) return null;
      const [row] = await tx
        .insert(pet)
        .values({ id: crypto.randomUUID(), userId: ownerId, ...data })
        .returning(petColumns);
      return row ? toPet(row) : null;
    });
  }

  async update(ownerId: string, id: string, data: PetData): Promise<Pet | null> {
    const [row] = await this.db
      .update(pet)
      .set({ ...data, updatedAt: sql`now()` })
      .where(own(ownerId, id))
      .returning(petColumns);
    return row ? toPet(row) : null;
  }

  async remove(ownerId: string, id: string): Promise<{ photoKey: string | null } | null> {
    const [row] = await this.db
      .delete(pet)
      .where(own(ownerId, id))
      .returning({ photoKey: pet.photoKey });
    return row ?? null;
  }

  setPhoto(
    ownerId: string,
    id: string,
    key: string | null,
  ): Promise<{ previous: string | null } | null> {
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .select({ previous: pet.photoKey })
        .from(pet)
        .where(own(ownerId, id))
        .for('update');
      if (!row) return null;
      await tx.update(pet).set({ photoKey: key, updatedAt: sql`now()` }).where(own(ownerId, id));
      return row;
    });
  }
}

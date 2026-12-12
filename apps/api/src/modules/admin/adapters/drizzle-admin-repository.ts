import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { DATABASE, type Database } from '../../../database/database.module.js';
import { admin } from '../../../database/schema.js';
import { AdminRepository } from '../application/admin-repository.port.js';

@Injectable()
export class DrizzleAdminRepository extends AdminRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {
    super();
  }

  async isAdmin(userId: string) {
    const [row] = await this.db
      .select({ id: admin.userId })
      .from(admin)
      .where(eq(admin.userId, userId));
    return Boolean(row);
  }
}

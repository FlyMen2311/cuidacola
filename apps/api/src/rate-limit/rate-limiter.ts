import { Inject, Injectable } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import { DATABASE, type Database } from '../database/database.module.js';

export interface Allowance {
  allowed: boolean;
  /** Seconds until the window ends, for `Retry-After`. */
  retryAfter: number;
}

/**
 * Counts requests per key in fixed windows, in the database so that every copy of the API shares the
 * count. One statement does it all, so two requests at once cannot both take the last place.
 */
@Injectable()
export class RateLimiter {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async hit(key: string, windowSeconds: number, max: number): Promise<Allowance> {
    const result = await this.db.execute<{ count: number; left: number }>(sql`
      insert into api_rate_limit as r (key, count, window_started_at)
      values (${key}, 1, now())
      on conflict (key) do update set
        count = case
          when r.window_started_at <= now() - make_interval(secs => ${windowSeconds}) then 1
          else r.count + 1
        end,
        window_started_at = case
          when r.window_started_at <= now() - make_interval(secs => ${windowSeconds}) then now()
          else r.window_started_at
        end
      returning count,
        ceil(extract(epoch from (r.window_started_at + make_interval(secs => ${windowSeconds}) - now())))::int as left
    `);
    const row = result.rows[0];
    return {
      allowed: (row?.count ?? 1) <= max,
      retryAfter: Math.max(1, row?.left ?? windowSeconds),
    };
  }

  /** Forgets the windows that ended long ago; counts that old mean nothing. */
  async tidy(olderThanSeconds: number): Promise<void> {
    await this.db.execute(
      sql`delete from api_rate_limit where window_started_at < now() - make_interval(secs => ${olderThanSeconds})`,
    );
  }
}

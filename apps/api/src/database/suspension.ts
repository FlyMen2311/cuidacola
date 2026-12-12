import { type AnyColumn, type SQL, sql } from 'drizzle-orm';

/** Whether the account of `userId` is suspended right now: not lifted, and not past its end. */
export const suspendedNow = (userId: AnyColumn): SQL =>
  sql`exists (
    select 1 from suspension
    where suspension.user_id = ${userId}
      and suspension.lifted_at is null
      and (suspension.until is null or suspension.until > now())
  )`;

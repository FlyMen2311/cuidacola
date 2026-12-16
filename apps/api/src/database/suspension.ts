import { type AnyColumn, type SQL, sql } from 'drizzle-orm';

/** Of a row of `suspension`: not lifted, and not past its end. */
export const suspensionInForce: SQL = sql`suspension.lifted_at is null and (suspension.until is null or suspension.until > now())`;

/** Whether the account of `userId` is suspended right now. */
export const suspendedNow = (userId: AnyColumn): SQL =>
  sql`exists (
    select 1 from suspension
    where suspension.user_id = ${userId}
      and ${suspensionInForce}
  )`;

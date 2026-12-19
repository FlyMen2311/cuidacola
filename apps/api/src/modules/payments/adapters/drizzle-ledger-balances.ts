import { Inject, Injectable } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import { DATABASE, type Database } from '../../../database/database.module.js';
import { type Balance, LedgerBalances } from '../application/ledger-balances.port.js';

interface Row extends Record<string, unknown> {
  booking_id: string;
  reference: string;
  status: string | null;
  amount_cents: number | null;
  refund_cents: number | null;
  fee_cents: number | null;
  payout_cents: number | null;
  held: number;
  payout: number;
  fee: number;
  refund: number;
}

/**
 * Each charge once: the payments that moved money (not those still pending) and what the ledger wrote for their
 * charge, with every correction taken off the kind of the entry it corrects; and the charges of the ledger that
 * have no payment (they went back).
 */
@Injectable()
export class DrizzleLedgerBalances extends LedgerBalances {
  constructor(@Inject(DATABASE) private readonly db: Database) {
    super();
  }

  async all(): Promise<Balance[]> {
    const { rows } = await this.db.execute<Row>(sql`
      with moves as (
        select coalesce(fixed.reference, e.reference) as reference,
               coalesce(fixed.booking_id, e.booking_id) as booking_id,
               coalesce(fixed.kind, e.kind) as kind,
               case when e.kind = 'correction' then -e.amount_cents else e.amount_cents end as cents
        from ledger_entry e
        left join ledger_entry fixed on fixed.id = e.corrects
      ),
      written as (
        select reference, min(booking_id) as booking_id,
               coalesce(sum(cents) filter (where kind = 'held'), 0)::int as held,
               coalesce(sum(cents) filter (where kind = 'payout'), 0)::int as payout,
               coalesce(sum(cents) filter (where kind = 'fee'), 0)::int as fee,
               coalesce(sum(cents) filter (where kind = 'refund'), 0)::int as refund
        from moves group by reference
      )
      select coalesce(p.booking_id, w.booking_id) as booking_id,
             coalesce(p.reference, w.reference) as reference,
             p.status, p.amount_cents, p.refund_cents, p.fee_cents, p.payout_cents,
             coalesce(w.held, 0) as held, coalesce(w.payout, 0) as payout,
             coalesce(w.fee, 0) as fee, coalesce(w.refund, 0) as refund
      from (select * from payment where status <> 'pending') p
      full join written w on w.reference = p.reference
      order by 1, 2`);
    return rows.map((row) => {
      const closed = row.status !== null && row.status !== 'held';
      return {
        bookingId: row.booking_id,
        reference: row.reference,
        expected:
          row.status === null
            ? null
            : {
                held: row.amount_cents ?? 0,
                payout: closed ? (row.payout_cents ?? 0) : 0,
                fee: closed ? (row.fee_cents ?? 0) : 0,
                refund: closed ? (row.refund_cents ?? 0) : 0,
              },
        written: { held: row.held, payout: row.payout, fee: row.fee, refund: row.refund },
      };
    });
  }
}

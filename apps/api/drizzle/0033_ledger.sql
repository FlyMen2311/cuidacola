CREATE TABLE "ledger_entry" (
	"id" text PRIMARY KEY NOT NULL,
	"booking_id" text NOT NULL,
	"kind" text NOT NULL,
	"amount_cents" integer NOT NULL,
	"currency" text DEFAULT 'EUR' NOT NULL,
	"reference" text NOT NULL,
	"cause" text NOT NULL,
	"decision_id" text,
	"corrects" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ledger_entry_amount" CHECK ("ledger_entry"."amount_cents" > 0),
	CONSTRAINT "ledger_entry_currency" CHECK ("ledger_entry"."currency" in ('EUR')),
	CONSTRAINT "ledger_entry_kind" CHECK ("ledger_entry"."kind" in ('held', 'payout', 'fee', 'refund', 'correction')),
	CONSTRAINT "ledger_entry_cause" CHECK ("ledger_entry"."cause" in ('checkout', 'due', 'cancellation', 'dispute', 'duplicate', 'late', 'opening', 'correction')),
	CONSTRAINT "ledger_entry_correction" CHECK (("ledger_entry"."kind" = 'correction') = ("ledger_entry"."corrects" is not null))
);
--> statement-breakpoint
ALTER TABLE "ledger_entry" ADD CONSTRAINT "ledger_entry_corrects_ledger_entry_id_fk" FOREIGN KEY ("corrects") REFERENCES "public"."ledger_entry"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ledger_entry_booking_idx" ON "ledger_entry" USING btree ("booking_id");--> statement-breakpoint
CREATE UNIQUE INDEX "ledger_entry_once_idx" ON "ledger_entry" USING btree ("reference","kind") WHERE "ledger_entry"."kind" <> 'correction';--> statement-breakpoint
CREATE UNIQUE INDEX "ledger_entry_correction_idx" ON "ledger_entry" USING btree ("corrects");--> statement-breakpoint
-- Every movement of money stays as it was written (constitution II, spec 022 FR-006).
CREATE FUNCTION ledger_entry_append_only() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'ledger_entry is append-only';
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER ledger_entry_no_change
  BEFORE UPDATE OR DELETE ON "ledger_entry"
  FOR EACH ROW EXECUTE FUNCTION ledger_entry_append_only();
--> statement-breakpoint
CREATE TRIGGER ledger_entry_no_truncate
  BEFORE TRUNCATE ON "ledger_entry"
  FOR EACH STATEMENT EXECUTE FUNCTION ledger_entry_append_only();
--> statement-breakpoint
-- The payments that exist open the ledger with what their state already says (FR-008): what was held and, once
-- settled, what went to the sitter, to Cuidacola and back to the owner. A pending payment moved nothing yet.
INSERT INTO "ledger_entry" ("id", "booking_id", "kind", "amount_cents", "reference", "cause")
SELECT gen_random_uuid()::text, p."booking_id", e.kind, e.amount, p."reference", 'opening'
FROM "payment" p
CROSS JOIN LATERAL (VALUES
  ('held', p."amount_cents"),
  ('payout', CASE WHEN p."status" <> 'held' THEN p."payout_cents" END),
  ('fee', CASE WHEN p."status" <> 'held' THEN p."fee_cents" END),
  ('refund', CASE WHEN p."status" <> 'held' THEN p."refund_cents" END)
) AS e(kind, amount)
WHERE p."status" <> 'pending' AND e.amount > 0;

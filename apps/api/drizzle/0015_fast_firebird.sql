CREATE TABLE "dispute_decision" (
	"id" text PRIMARY KEY NOT NULL,
	"booking_id" text NOT NULL,
	"decided_by" text NOT NULL,
	"outcome" text NOT NULL,
	"refund_cents" integer NOT NULL,
	"amount_cents" integer NOT NULL,
	"reason" text NOT NULL,
	"decided_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "dispute_decision_booking_idx" ON "dispute_decision" USING btree ("booking_id");
CREATE TABLE "appeal" (
	"id" text PRIMARY KEY NOT NULL,
	"suspension_id" text NOT NULL,
	"statement" text NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "appeal_decision" (
	"id" text PRIMARY KEY NOT NULL,
	"appeal_id" text NOT NULL,
	"decided_by" text NOT NULL,
	"outcome" text NOT NULL,
	"reason" text NOT NULL,
	"decided_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "appeal" ADD CONSTRAINT "appeal_suspension_id_suspension_id_fk" FOREIGN KEY ("suspension_id") REFERENCES "public"."suspension"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "appeal_one_per_suspension_idx" ON "appeal" USING btree ("suspension_id");
--> statement-breakpoint
-- The record of what administrators decide about appeals is never edited or erased (spec 011).
CREATE FUNCTION appeal_decision_append_only() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'appeal_decision is append-only';
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER appeal_decision_no_change
  BEFORE UPDATE OR DELETE ON "appeal_decision"
  FOR EACH ROW EXECUTE FUNCTION appeal_decision_append_only();
--> statement-breakpoint
CREATE TRIGGER appeal_decision_no_truncate
  BEFORE TRUNCATE ON "appeal_decision"
  FOR EACH STATEMENT EXECUTE FUNCTION appeal_decision_append_only();

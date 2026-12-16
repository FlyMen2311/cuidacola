CREATE TABLE "reply_decision" (
	"id" text PRIMARY KEY NOT NULL,
	"reply_id" text NOT NULL,
	"decided_by" text NOT NULL,
	"outcome" text NOT NULL,
	"reason" text NOT NULL,
	"decided_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reply_report" (
	"id" text PRIMARY KEY NOT NULL,
	"reply_id" text NOT NULL,
	"reporter_id" text,
	"name" text,
	"email" text,
	"reason" text NOT NULL,
	"details" text,
	"status" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "reply_report" ADD CONSTRAINT "reply_report_reply_id_review_reply_id_fk" FOREIGN KEY ("reply_id") REFERENCES "public"."review_reply"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reply_report" ADD CONSTRAINT "reply_report_reporter_id_user_id_fk" FOREIGN KEY ("reporter_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "reply_decision_reply_idx" ON "reply_decision" USING btree ("reply_id");--> statement-breakpoint
CREATE UNIQUE INDEX "reply_report_one_per_account_idx" ON "reply_report" USING btree ("reply_id","reporter_id");--> statement-breakpoint
CREATE UNIQUE INDEX "reply_report_one_per_email_idx" ON "reply_report" USING btree ("reply_id","email");--> statement-breakpoint
CREATE INDEX "reply_report_reporter_idx" ON "reply_report" USING btree ("reporter_id");--> statement-breakpoint
-- The record of what administrators decide about answers is never edited or erased (spec 016, FR-014).
CREATE FUNCTION reply_decision_append_only() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'reply_decision is append-only';
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER reply_decision_no_change
  BEFORE UPDATE OR DELETE ON "reply_decision"
  FOR EACH ROW EXECUTE FUNCTION reply_decision_append_only();
--> statement-breakpoint
CREATE TRIGGER reply_decision_no_truncate
  BEFORE TRUNCATE ON "reply_decision"
  FOR EACH STATEMENT EXECUTE FUNCTION reply_decision_append_only();

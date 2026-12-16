ALTER TABLE "text_decision" RENAME COLUMN "reply_id" TO "target_id";--> statement-breakpoint
DROP INDEX "reply_decision_reply_idx";--> statement-breakpoint
DROP INDEX "reply_report_one_per_account_idx";--> statement-breakpoint
DROP INDEX "reply_report_one_per_email_idx";--> statement-breakpoint
DROP INDEX "reply_report_reporter_idx";--> statement-breakpoint
ALTER TABLE "text_report" ALTER COLUMN "reply_id" DROP NOT NULL;--> statement-breakpoint
-- Every decision so far is about an answer. A default fills them in without an update, which the trigger forbids.
ALTER TABLE "text_decision" ADD COLUMN "target" text DEFAULT 'reply' NOT NULL;--> statement-breakpoint
ALTER TABLE "text_decision" ALTER COLUMN "target" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "text_decision" ADD COLUMN "cause" text;--> statement-breakpoint
ALTER TABLE "text_decision" ADD COLUMN "rating" integer;--> statement-breakpoint
ALTER TABLE "text_report" ADD COLUMN "review_id" text;--> statement-breakpoint
ALTER TABLE "review" ADD COLUMN "comment_hidden_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "review" ADD COLUMN "withdrawn_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "text_report" ADD CONSTRAINT "text_report_review_id_review_id_fk" FOREIGN KEY ("review_id") REFERENCES "public"."review"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "text_decision_target_idx" ON "text_decision" USING btree ("target","target_id");--> statement-breakpoint
CREATE UNIQUE INDEX "text_report_reply_account_idx" ON "text_report" USING btree ("reply_id","reporter_id");--> statement-breakpoint
CREATE UNIQUE INDEX "text_report_reply_email_idx" ON "text_report" USING btree ("reply_id","email");--> statement-breakpoint
CREATE UNIQUE INDEX "text_report_review_account_idx" ON "text_report" USING btree ("review_id","reporter_id");--> statement-breakpoint
CREATE UNIQUE INDEX "text_report_review_email_idx" ON "text_report" USING btree ("review_id","email");--> statement-breakpoint
CREATE INDEX "text_report_reporter_idx" ON "text_report" USING btree ("reporter_id");--> statement-breakpoint
ALTER TABLE "text_decision" ADD CONSTRAINT "text_decision_cause" CHECK (("text_decision"."outcome" = 'withdrawn') = ("text_decision"."cause" is not null));--> statement-breakpoint
ALTER TABLE "text_report" ADD CONSTRAINT "text_report_one_text" CHECK (num_nonnulls("text_report"."reply_id", "text_report"."review_id") = 1);--> statement-breakpoint
-- The triggers that keep the record from being edited or erased moved with the table; only their names change.
ALTER TRIGGER reply_decision_no_change ON "text_decision" RENAME TO text_decision_no_change;--> statement-breakpoint
ALTER TRIGGER reply_decision_no_truncate ON "text_decision" RENAME TO text_decision_no_truncate;--> statement-breakpoint
ALTER FUNCTION reply_decision_append_only() RENAME TO text_decision_append_only;--> statement-breakpoint
CREATE OR REPLACE FUNCTION text_decision_append_only() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'text_decision is append-only';
END;
$$ LANGUAGE plpgsql;

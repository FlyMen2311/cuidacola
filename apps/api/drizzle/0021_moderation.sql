CREATE TABLE "report_decision" (
	"id" text PRIMARY KEY NOT NULL,
	"report_id" text NOT NULL,
	"subject_id" text NOT NULL,
	"decided_by" text NOT NULL,
	"outcome" text NOT NULL,
	"reason" text NOT NULL,
	"suspended_until" timestamp with time zone,
	"decided_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "suspension" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"report_id" text NOT NULL,
	"reason" text NOT NULL,
	"until" timestamp with time zone,
	"lifted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "suspension" ADD CONSTRAINT "suspension_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "report_decision_report_idx" ON "report_decision" USING btree ("report_id");--> statement-breakpoint
CREATE INDEX "suspension_user_idx" ON "suspension" USING btree ("user_id");
--> statement-breakpoint
-- The record of what administrators decide about reports is never edited or erased (spec 011).
CREATE FUNCTION report_decision_append_only() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'report_decision is append-only';
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER report_decision_no_change
  BEFORE UPDATE OR DELETE ON "report_decision"
  FOR EACH ROW EXECUTE FUNCTION report_decision_append_only();
--> statement-breakpoint
CREATE TRIGGER report_decision_no_truncate
  BEFORE TRUNCATE ON "report_decision"
  FOR EACH STATEMENT EXECUTE FUNCTION report_decision_append_only();

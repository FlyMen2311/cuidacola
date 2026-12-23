CREATE TABLE "suspension_lift" (
	"id" text PRIMARY KEY NOT NULL,
	"suspension_id" text NOT NULL,
	"lifted_by" text NOT NULL,
	"reason" text NOT NULL,
	"lifted_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "suspension_lift_one_per_suspension_idx" ON "suspension_lift" USING btree ("suspension_id");--> statement-breakpoint
-- Who lifts a suspension and why is never edited or erased (spec 028).
CREATE FUNCTION suspension_lift_append_only() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'suspension_lift is append-only';
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER suspension_lift_no_change
  BEFORE UPDATE OR DELETE ON "suspension_lift"
  FOR EACH ROW EXECUTE FUNCTION suspension_lift_append_only();
--> statement-breakpoint
CREATE TRIGGER suspension_lift_no_truncate
  BEFORE TRUNCATE ON "suspension_lift"
  FOR EACH STATEMENT EXECUTE FUNCTION suspension_lift_append_only();

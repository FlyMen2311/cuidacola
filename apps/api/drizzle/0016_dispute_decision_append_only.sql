-- The record of what administrators decide about disputed money is never edited or erased (spec 010, FR-010).
CREATE FUNCTION dispute_decision_append_only() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'dispute_decision is append-only';
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER dispute_decision_no_change
  BEFORE UPDATE OR DELETE ON "dispute_decision"
  FOR EACH ROW EXECUTE FUNCTION dispute_decision_append_only();
--> statement-breakpoint
CREATE TRIGGER dispute_decision_no_truncate
  BEFORE TRUNCATE ON "dispute_decision"
  FOR EACH STATEMENT EXECUTE FUNCTION dispute_decision_append_only();

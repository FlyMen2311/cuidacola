CREATE INDEX "chat_message_sender_idx" ON "chat_message" USING btree ("sender_id");--> statement-breakpoint
CREATE INDEX "report_reporter_idx" ON "report" USING btree ("reporter_id");--> statement-breakpoint
CREATE INDEX "review_author_idx" ON "review" USING btree ("author_id");
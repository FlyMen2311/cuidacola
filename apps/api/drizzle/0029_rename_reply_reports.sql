ALTER TABLE "reply_decision" RENAME TO "text_decision";--> statement-breakpoint
ALTER TABLE "reply_report" RENAME TO "text_report";--> statement-breakpoint
ALTER TABLE "text_report" DROP CONSTRAINT "reply_report_reply_id_review_reply_id_fk";
--> statement-breakpoint
ALTER TABLE "text_report" DROP CONSTRAINT "reply_report_reporter_id_user_id_fk";
--> statement-breakpoint
ALTER TABLE "text_report" ADD CONSTRAINT "text_report_reply_id_review_reply_id_fk" FOREIGN KEY ("reply_id") REFERENCES "public"."review_reply"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "text_report" ADD CONSTRAINT "text_report_reporter_id_user_id_fk" FOREIGN KEY ("reporter_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
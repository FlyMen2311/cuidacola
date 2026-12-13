ALTER TABLE "booking" ADD COLUMN "accepted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "booking" ADD COLUMN "pay_reminder_sent_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "booking" ADD COLUMN "lapse_notice_sent_at" timestamp with time zone;
--> statement-breakpoint
UPDATE "booking" SET "accepted_at" = "updated_at" WHERE "status" = 'accepted';

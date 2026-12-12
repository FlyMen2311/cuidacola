ALTER TABLE "booking" ADD COLUMN "cancelled_by" text;--> statement-breakpoint
ALTER TABLE "booking" ADD COLUMN "cancelled_on" date;--> statement-breakpoint
ALTER TABLE "booking" ADD COLUMN "refund_cents" integer;--> statement-breakpoint
ALTER TABLE "payment" ADD COLUMN "refund_cents" integer DEFAULT 0 NOT NULL;
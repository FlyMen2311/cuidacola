CREATE TABLE "dispute_photo" (
	"id" text PRIMARY KEY NOT NULL,
	"booking_id" text NOT NULL,
	"side" text NOT NULL,
	"key" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "dispute_photo" ADD CONSTRAINT "dispute_photo_booking_id_dispute_booking_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."dispute"("booking_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "dispute_photo_booking_idx" ON "dispute_photo" USING btree ("booking_id");
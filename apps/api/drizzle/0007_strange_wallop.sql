CREATE TABLE "booking" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"sitter_id" text NOT NULL,
	"service" text NOT NULL,
	"from_date" date NOT NULL,
	"to_date" date NOT NULL,
	"status" text NOT NULL,
	"pets" jsonb NOT NULL,
	"message" text,
	"unit_cents" integer NOT NULL,
	"total_cents" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "booking" ADD CONSTRAINT "booking_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking" ADD CONSTRAINT "booking_sitter_id_user_id_fk" FOREIGN KEY ("sitter_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "booking_owner_idx" ON "booking" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "booking_sitter_idx" ON "booking" USING btree ("sitter_id");
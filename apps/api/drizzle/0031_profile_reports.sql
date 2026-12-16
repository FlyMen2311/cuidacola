CREATE TABLE "profile_copy" (
	"id" text PRIMARY KEY NOT NULL,
	"sitter_id" text NOT NULL,
	"first_name" text NOT NULL,
	"last_initial" text NOT NULL,
	"city" text NOT NULL,
	"description" text NOT NULL,
	"photo_key" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "profile_measure" (
	"user_id" text PRIMARY KEY NOT NULL,
	"hidden_name" text,
	"hidden_description" text,
	"hidden_by" text,
	"hidden_at" timestamp with time zone,
	"hidden_reason" text,
	"photo_hash" text,
	"photo_by" text,
	"photo_at" timestamp with time zone,
	"photo_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profile_measure_hidden" CHECK (num_nonnulls("profile_measure"."hidden_by", "profile_measure"."hidden_at", "profile_measure"."hidden_reason") = case when num_nonnulls("profile_measure"."hidden_name", "profile_measure"."hidden_description") > 0 then 3 else 0 end),
	CONSTRAINT "profile_measure_photo" CHECK (num_nonnulls("profile_measure"."photo_hash", "profile_measure"."photo_by", "profile_measure"."photo_at", "profile_measure"."photo_reason") in (0, 4))
);
--> statement-breakpoint
ALTER TABLE "text_report" DROP CONSTRAINT "text_report_one_text";--> statement-breakpoint
ALTER TABLE "text_report" ADD COLUMN "sitter_id" text;--> statement-breakpoint
ALTER TABLE "text_report" ADD COLUMN "copy_id" text;--> statement-breakpoint
ALTER TABLE "profile_copy" ADD CONSTRAINT "profile_copy_sitter_id_user_id_fk" FOREIGN KEY ("sitter_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_measure" ADD CONSTRAINT "profile_measure_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "profile_copy_sitter_idx" ON "profile_copy" USING btree ("sitter_id");--> statement-breakpoint
ALTER TABLE "text_report" ADD CONSTRAINT "text_report_sitter_id_user_id_fk" FOREIGN KEY ("sitter_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "text_report" ADD CONSTRAINT "text_report_copy_id_profile_copy_id_fk" FOREIGN KEY ("copy_id") REFERENCES "public"."profile_copy"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "text_report_profile_account_idx" ON "text_report" USING btree ("sitter_id","reporter_id") WHERE "text_report"."status" = 'open';--> statement-breakpoint
CREATE UNIQUE INDEX "text_report_profile_email_idx" ON "text_report" USING btree ("sitter_id","email") WHERE "text_report"."status" = 'open';--> statement-breakpoint
CREATE INDEX "text_report_sitter_idx" ON "text_report" USING btree ("sitter_id");--> statement-breakpoint
CREATE INDEX "text_report_copy_idx" ON "text_report" USING btree ("copy_id");--> statement-breakpoint
ALTER TABLE "text_report" ADD CONSTRAINT "text_report_copy_of_profile" CHECK ("text_report"."copy_id" is null or "text_report"."sitter_id" is not null);--> statement-breakpoint
ALTER TABLE "text_report" ADD CONSTRAINT "text_report_one_text" CHECK (num_nonnulls("text_report"."reply_id", "text_report"."review_id", "text_report"."sitter_id") = 1);
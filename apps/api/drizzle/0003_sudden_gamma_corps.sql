CREATE TABLE "sitter_offer" (
	"user_id" text PRIMARY KEY NOT NULL,
	"description" text NOT NULL,
	"boarding_cents" integer,
	"visit_cents" integer,
	"walk_cents" integer,
	"pets" text[] NOT NULL,
	"dog_sizes" text[] NOT NULL,
	"max_pets" integer NOT NULL,
	"weekdays" integer[] NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sitter_offer" ADD CONSTRAINT "sitter_offer_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
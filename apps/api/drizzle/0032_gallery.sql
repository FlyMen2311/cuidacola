CREATE TABLE "gallery_photo" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"position" integer NOT NULL,
	"photo_key" text NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"caption" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "gallery_photo_photo_key_unique" UNIQUE("photo_key"),
	CONSTRAINT "gallery_photo_size" CHECK ("gallery_photo"."width" > 0 and "gallery_photo"."height" > 0)
);
--> statement-breakpoint
CREATE TABLE "profile_copy_photo" (
	"copy_id" text NOT NULL,
	"position" integer NOT NULL,
	"photo_key" text NOT NULL,
	"caption" text,
	CONSTRAINT "profile_copy_photo_copy_id_position_pk" PRIMARY KEY("copy_id","position")
);
--> statement-breakpoint
CREATE TABLE "removed_photo" (
	"user_id" text NOT NULL,
	"photo_hash" text NOT NULL,
	"reason" text NOT NULL,
	"removed_by" text NOT NULL,
	"removed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"seen_at" timestamp with time zone,
	CONSTRAINT "removed_photo_user_id_photo_hash_pk" PRIMARY KEY("user_id","photo_hash")
);
--> statement-breakpoint
ALTER TABLE "gallery_photo" ADD CONSTRAINT "gallery_photo_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_copy_photo" ADD CONSTRAINT "profile_copy_photo_copy_id_profile_copy_id_fk" FOREIGN KEY ("copy_id") REFERENCES "public"."profile_copy"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "removed_photo" ADD CONSTRAINT "removed_photo_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "gallery_photo_user_idx" ON "gallery_photo" USING btree ("user_id","position");--> statement-breakpoint
CREATE INDEX "profile_copy_photo_key_idx" ON "profile_copy_photo" USING btree ("photo_key");
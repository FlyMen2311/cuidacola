-- Generated, then edited by hand: drizzle-kit quotes the geography type.
CREATE EXTENSION IF NOT EXISTS postgis;--> statement-breakpoint
CREATE TABLE "postal_area" (
	"code" text PRIMARY KEY NOT NULL,
	"location" geography(Point, 4326) NOT NULL
);
--> statement-breakpoint
CREATE INDEX "postal_area_location_idx" ON "postal_area" USING gist ("location");--> statement-breakpoint
CREATE INDEX "profile_postal_code_idx" ON "profile" USING btree ("postal_code");

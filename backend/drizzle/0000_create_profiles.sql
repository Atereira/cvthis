CREATE TABLE "profiles" (
	"id" uuid PRIMARY KEY NOT NULL,
	"cv_pdf_path" text,
	"cv_text" text,
	"tech_stack" text[] DEFAULT '{}' NOT NULL,
	"locations" text[] DEFAULT '{}' NOT NULL
);
--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_id_users_id_fk" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;
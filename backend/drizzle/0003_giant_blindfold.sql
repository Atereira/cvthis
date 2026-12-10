CREATE TYPE "public"."suggestion_status" AS ENUM('new', 'applied', 'ignored');--> statement-breakpoint
CREATE TABLE "job_suggestions" (
	"user_id" uuid NOT NULL,
	"job_id" integer NOT NULL,
	"score" integer,
	"matched" text[],
	"missing" text[],
	"summary" text,
	"status" "suggestion_status" DEFAULT 'new' NOT NULL,
	"tailored_cv_path" text,
	CONSTRAINT "job_suggestions_user_id_job_id_pk" PRIMARY KEY("user_id","job_id")
);
--> statement-breakpoint
ALTER TABLE "job_suggestions" ADD CONSTRAINT "job_suggestions_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "job_suggestions" ADD CONSTRAINT "job_suggestions_job_id_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."jobs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "job_suggestions_job_id_idx" ON "job_suggestions" USING btree ("job_id");
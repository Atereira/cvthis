ALTER TABLE "jobs" RENAME COLUMN "source_id" TO "source_job_id";--> statement-breakpoint
ALTER TABLE "jobs" DROP CONSTRAINT "jobs_source_source_id_unique";--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_source_source_job_id_unique" UNIQUE("source","source_job_id");
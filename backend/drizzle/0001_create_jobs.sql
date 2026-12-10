CREATE TYPE "public"."job_source" AS ENUM('himalayas', 'jobicy', 'gmail');--> statement-breakpoint
CREATE TYPE "public"."work_mode" AS ENUM('remote', 'hybrid', 'onsite');--> statement-breakpoint
CREATE TABLE "jobs" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "jobs_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"source" "job_source" NOT NULL,
	"source_id" varchar NOT NULL,
	"title" varchar NOT NULL,
	"company" varchar NOT NULL,
	"description" text,
	"location" text,
	"work_mode" "work_mode",
	"salary_min" integer,
	"salary_max" integer,
	"salary_currency" varchar,
	"salary_period" varchar,
	"url" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "jobs_source_source_id_unique" UNIQUE("source","source_id")
);

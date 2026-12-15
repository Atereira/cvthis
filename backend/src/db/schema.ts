import {
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { authUsers } from "drizzle-orm/supabase";
import type { CvContact } from "../cv/types.ts";

export const profiles = pgTable("profiles", {
  id: uuid()
    .primaryKey()
    .references(() => authUsers.id, { onDelete: "cascade" }),
  cvPdfPath: text("cv_pdf_path"),
  cvText: text("cv_text"),
  techStack: text("tech_stack").array().notNull().default([]),
  locations: text().array().notNull().default([]),
  cvContact: jsonb("cv_contact").$type<CvContact>(),
});

export const jobSource = pgEnum("job_source", ["himalayas", "jobicy", "gmail"]);
export const workMode = pgEnum("work_mode", ["remote", "hybrid", "onsite"]);

export const jobs = pgTable(
  "jobs",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    source: jobSource().notNull(),
    sourceJobId: varchar("source_job_id").notNull(),
    title: varchar().notNull(),
    company: varchar().notNull(),
    description: text(),
    location: text(),
    workMode: workMode("work_mode"),
    salaryMin: integer("salary_min"),
    salaryMax: integer("salary_max"),
    salaryCurrency: varchar("salary_currency"),
    salaryPeriod: varchar("salary_period"),
    url: text().notNull(),
    extra: jsonb().$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("jobs_source_source_job_id_unique").on(table.source, table.sourceJobId),
  ],
);

export const suggestionStatus = pgEnum("suggestion_status", ["new", "applied", "ignored"]);

export const jobSuggestions = pgTable(
  "job_suggestions",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    jobId: integer("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    score: integer(),
    matched: text().array(),
    missing: text().array(),
    summary: text(),
    status: suggestionStatus().notNull().default("new"),
    tailoredCvPath: text("tailored_cv_path"),
    tailoredAt: timestamp("tailored_at", { withTimezone: true }),
    scoredAt: timestamp("scored_at", { withTimezone: true }),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.jobId] }),
    index("job_suggestions_job_id_idx").on(table.jobId),
  ],
);

export const applicationOutcome = pgEnum("application_outcome", [
  "applied",
  "callback",
  "interview",
  "offer",
  "rejected",
]);

export const applications = pgTable(
  "applications",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    jobId: integer("job_id").references(() => jobs.id, { onDelete: "set null" }),
    title: varchar().notNull(),
    company: varchar().notNull(),
    url: text().notNull(),
    tailoredCvPath: text("tailored_cv_path"),
    outcome: applicationOutcome().notNull().default("applied"),
    appliedAt: timestamp("applied_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("applications_user_id_job_id_unique").on(table.userId, table.jobId),
    index("applications_job_id_idx").on(table.jobId),
  ],
);

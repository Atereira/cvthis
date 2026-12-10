import type { jobs } from "../db/schema.ts";

export type NewJob = typeof jobs.$inferInsert;

export type SkippedJob = { sourceJobId: string; reason: string };

export type FetchResult = { jobs: NewJob[]; skipped: SkippedJob[] };

export type JobSource = {
  name: NewJob["source"];
  fetchJobs(): Promise<FetchResult>;
};

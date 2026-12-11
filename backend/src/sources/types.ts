import type { jobs } from "../db/schema.ts";
import type { SKIP_REASONS, STOP_REASONS } from "./constants.ts";

export type NewJob = typeof jobs.$inferInsert;

export type SkipReason = (typeof SKIP_REASONS)[number];

export type StopReason = (typeof STOP_REASONS)[number];

export type SkippedJob = { sourceJobId: string; reason: SkipReason; detail?: string };

export type StoppedEarly = { reason: StopReason; detail?: string };

export type FetchResult = { jobs: NewJob[]; skipped: SkippedJob[]; stoppedEarly?: StoppedEarly };

export type JobSource = {
  name: NewJob["source"];
  fetchJobs(): Promise<FetchResult>;
};

import type { z } from "zod";
import type { jobs } from "../../db/schema.ts";
import type { IGNORE_REASONS, SKIP_REASONS, STOP_REASONS } from "./codes.ts";

export type NewJob = typeof jobs.$inferInsert;
export type SourceName = NewJob["source"];

export type SkipReason = (typeof SKIP_REASONS)[number];
export type IgnoreReason = (typeof IGNORE_REASONS)[number];
export type StopReason = (typeof STOP_REASONS)[number];

export type Keep = { kind: "keep"; job: NewJob };
export type Skip = { kind: "skip"; reason: SkipReason; detail?: string };
export type Ignore = { kind: "ignore"; reason: IgnoreReason };
export type Outcome = Keep | Skip | Ignore;

export type Filter<Raw> = (raw: Raw) => Ignore | null;

export type PageToken = string | number | undefined;
export type Page = { items: unknown[]; next: PageToken | null };

export type SourceAdapter<Raw> = {
  name: SourceName;
  maxPages: number;
  pauseMs: number;
  fetchPage(token: PageToken): Promise<Page>;
  schema: z.ZodType<Raw>;
  idOf(item: unknown): string;
  filters: Filter<Raw>[];
  toJob(raw: Raw): Keep | Skip;
  stopWhenWholePageIs?: IgnoreReason;
};

export type SkippedJob = { sourceJobId: string; reason: SkipReason; detail?: string };
export type IgnoredCounts = Partial<Record<IgnoreReason, number>>;
export type StoppedEarly = { reason: StopReason; detail?: string };

export type FetchResult = {
  jobs: NewJob[];
  skipped: SkippedJob[];
  ignored: IgnoredCounts;
  stoppedEarly?: StoppedEarly;
};

export type JobSource = {
  name: SourceName;
  fetchJobs(): Promise<FetchResult>;
};

import { db } from "../db/client.ts";
import { jobs } from "../db/schema.ts";
import { sources } from "../sources/index.ts";
import type { IgnoredCounts, NewJob, SkippedJob, StoppedEarly } from "../sources/core/types.ts";
import { errorMessage } from "../utils/helpers.ts";

export type SourceReport = {
  source: string;
  fetched: number;
  saved: number;
  duplicates: number;
  ignored: IgnoredCounts;
  skipped: SkippedJob[];
  stoppedEarly?: StoppedEarly;
  error?: string;
};

function dedupe(list: NewJob[]): NewJob[] {
  const bySourceJobId = new Map<string, NewJob>();

  for (const job of list) {
    bySourceJobId.set(job.sourceJobId, job);
  }

  return [...bySourceJobId.values()];
}

async function save(list: NewJob[]): Promise<number> {
  if (list.length === 0) {
    return 0;
  }

  const inserted = await db
    .insert(jobs)
    .values(list)
    .onConflictDoNothing({ target: [jobs.source, jobs.sourceJobId] })
    .returning({ id: jobs.id });

  return inserted.length;
}

function countIgnored(ignored: IgnoredCounts): number {
  let total = 0;

  for (const count of Object.values(ignored)) {
    total += count;
  }

  return total;
}

export async function fetchAllJobs(): Promise<SourceReport[]> {
  const reports: SourceReport[] = [];

  for (const source of sources) {
    try {
      const { jobs: found, skipped, ignored, stoppedEarly } = await source.fetchJobs();
      const unique = dedupe(found);
      const saved = await save(unique);

      reports.push({
        source: source.name,
        fetched: found.length + skipped.length + countIgnored(ignored),
        saved,
        duplicates: unique.length - saved,
        ignored,
        skipped,
        stoppedEarly,
      });
    } catch (error) {
      reports.push({
        source: source.name,
        fetched: 0,
        saved: 0,
        duplicates: 0,
        ignored: {},
        skipped: [],
        error: errorMessage(error),
      });
    }
  }

  return reports;
}

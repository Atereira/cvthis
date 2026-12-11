import { db } from "../db/client.ts";
import { jobs } from "../db/schema.ts";
import { sources } from "../sources/index.ts";
import type { NewJob, SkippedJob, StoppedEarly } from "../sources/types.ts";

export type SourceReport = {
  source: string;
  fetched: number;
  saved: number;
  duplicates: number;
  skipped: SkippedJob[];
  stoppedEarly?: StoppedEarly;
  error?: string;
};

function dedupe(list: NewJob[]): NewJob[] {
  const seen = new Map<string, NewJob>();
  for (const job of list) seen.set(job.sourceJobId, job);
  return [...seen.values()];
}

async function save(list: NewJob[]): Promise<number> {
  if (list.length === 0) return 0;
  const inserted = await db
    .insert(jobs)
    .values(list)
    .onConflictDoNothing({ target: [jobs.source, jobs.sourceJobId] })
    .returning({ id: jobs.id });
  return inserted.length;
}

export async function fetchAllJobs(): Promise<SourceReport[]> {
  const reports: SourceReport[] = [];

  for (const source of sources) {
    try {
      const { jobs: found, skipped, stoppedEarly } = await source.fetchJobs();
      const unique = dedupe(found);
      const saved = await save(unique);
      reports.push({
        source: source.name,
        fetched: found.length + skipped.length,
        saved,
        duplicates: unique.length - saved,
        skipped,
        stoppedEarly,
      });
    } catch (err) {
      reports.push({
        source: source.name,
        fetched: 0,
        saved: 0,
        duplicates: 0,
        skipped: [],
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return reports;
}

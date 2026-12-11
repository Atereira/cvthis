import { lt, or, sql } from "drizzle-orm";
import { db } from "../db/client.ts";
import { jobs } from "../db/schema.ts";
import { KEEP_JOBS_DAYS } from "./config.ts";

type Database = Pick<typeof db, "delete">;

export async function deleteOldJobs(database: Database = db): Promise<number> {
  const cutoff = new Date(Date.now() - KEEP_JOBS_DAYS * 24 * 60 * 60 * 1000);

  const isOld = lt(jobs.createdAt, cutoff);
  const isExpired = sql`(${jobs.extra}->>'expiresAt')::timestamptz < now()`;

  const deleted = await database
    .delete(jobs)
    .where(or(isOld, isExpired))
    .returning({ id: jobs.id });

  return deleted.length;
}

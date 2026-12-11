import { and, eq, notExists, sql } from "drizzle-orm";
import { db } from "../db/client.ts";
import { jobSuggestions, jobs, profiles } from "../db/schema.ts";
import { pickSuggestions } from "./prefilter.ts";

export type SuggestReport = { userId: string; checked: number; suggested: number };

export async function suggestJobs(): Promise<SuggestReport[]> {
  const users = await db.select({ id: profiles.id, techStack: profiles.techStack }).from(profiles);
  const reports: SuggestReport[] = [];

  for (const user of users) {
    const alreadySuggested = db
      .select({ one: sql`1` })
      .from(jobSuggestions)
      .where(and(eq(jobSuggestions.jobId, jobs.id), eq(jobSuggestions.userId, user.id)));

    const unchecked = await db
      .select({ id: jobs.id, title: jobs.title, description: jobs.description })
      .from(jobs)
      .where(notExists(alreadySuggested));

    const picked = pickSuggestions(user.techStack, unchecked);
    if (picked.length > 0) {
      const rows = picked.map((suggestion) => ({ userId: user.id, ...suggestion }));
      await db.insert(jobSuggestions).values(rows).onConflictDoNothing();
    }

    reports.push({ userId: user.id, checked: unchecked.length, suggested: picked.length });
  }

  return reports;
}

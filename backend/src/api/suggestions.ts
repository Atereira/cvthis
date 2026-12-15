import { eq, sql } from "drizzle-orm";
import { db } from "../db/client.ts";
import { jobSuggestions, jobs } from "../db/schema.ts";
import { getUserId } from "./core/auth.ts";
import { json, withErrors } from "./core/with-errors.ts";

export const getSuggestions = withErrors(async (event) => {
  const userId = await getUserId(event);

  const suggestions = await db
    .select({
      jobId: jobs.id,
      title: jobs.title,
      company: jobs.company,
      url: jobs.url,
      location: jobs.location,
      workMode: jobs.workMode,
      salaryMin: jobs.salaryMin,
      salaryMax: jobs.salaryMax,
      salaryCurrency: jobs.salaryCurrency,
      score: jobSuggestions.score,
      summary: jobSuggestions.summary,
      matched: jobSuggestions.matched,
      missing: jobSuggestions.missing,
      status: jobSuggestions.status,
      tailored: sql<boolean>`${jobSuggestions.tailoredCvPath} is not null`,
    })
    .from(jobSuggestions)
    .innerJoin(jobs, eq(jobs.id, jobSuggestions.jobId))
    .where(eq(jobSuggestions.userId, userId))
    .orderBy(sql`${jobSuggestions.score} desc nulls last`);

  return json(200, { suggestions });
});

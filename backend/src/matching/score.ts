import { and, count, desc, eq, gte, isNotNull, isNull, sql } from "drizzle-orm";
import { createJobScorer } from "../ai/index.ts";
import { AI_QUOTA } from "../ai/config.ts";
import { AiAccountError } from "../ai/types.ts";
import { db } from "../db/client.ts";
import { jobSuggestions, jobs, profiles } from "../db/schema.ts";
import { errorMessage, log } from "../utils/helpers.ts";

export type ScoreReport = {
  userId: string;
  scored: number;
  failed: number;
  quotaLeft: number;
};

function startOfTodayUtc(): Date {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  return today;
}

async function countScoredToday(userId: string): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(jobSuggestions)
    .where(and(eq(jobSuggestions.userId, userId), gte(jobSuggestions.scoredAt, startOfTodayUtc())));

  return row?.total ?? 0;
}

async function findUnscored(userId: string, limit: number) {
  return db
    .select({
      jobId: jobs.id,
      title: jobs.title,
      company: jobs.company,
      description: jobs.description,
    })
    .from(jobSuggestions)
    .innerJoin(jobs, eq(jobs.id, jobSuggestions.jobId))
    .where(and(eq(jobSuggestions.userId, userId), isNull(jobSuggestions.score)))
    .orderBy(desc(sql`cardinality(${jobSuggestions.matched})`))
    .limit(limit);
}

export async function scoreSuggestions(): Promise<ScoreReport[]> {
  const scorer = createJobScorer();
  const users = await db
    .select({ id: profiles.id, cvText: profiles.cvText })
    .from(profiles)
    .where(isNotNull(profiles.cvText));

  const reports: ScoreReport[] = [];

  for (const user of users) {
    const scoredToday = await countScoredToday(user.id);
    const quotaLeft = AI_QUOTA.scoresPerUserPerDay - scoredToday;
    const report: ScoreReport = { userId: user.id, scored: 0, failed: 0, quotaLeft };

    if (quotaLeft <= 0 || user.cvText === null) {
      reports.push(report);
      continue;
    }

    const unscored = await findUnscored(user.id, quotaLeft);

    for (const job of unscored) {
      try {
        const result = await scorer.scoreJob({
          cvText: user.cvText,
          job: { title: job.title, company: job.company, description: job.description ?? "" },
        });

        await db
          .update(jobSuggestions)
          .set({
            score: result.score,
            summary: result.summary,
            missing: result.missing,
            scoredAt: new Date(),
          })
          .where(and(eq(jobSuggestions.userId, user.id), eq(jobSuggestions.jobId, job.jobId)));

        report.scored += 1;
        report.quotaLeft -= 1;
      } catch (error) {
        if (error instanceof AiAccountError) {
          log("error", "scoring_stopped", { code: error.code, detail: error.message });
          reports.push(report);
          return reports;
        }

        report.failed += 1;
        log("warn", "score_failed", { userId: user.id, jobId: job.jobId, error: errorMessage(error) });
      }
    }

    reports.push(report);
  }

  return reports;
}

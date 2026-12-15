import { and, count, eq, gte } from "drizzle-orm";
import { AI_QUOTA } from "../ai/config.ts";
import { createAi } from "../ai/index.ts";
import { AiAccountError } from "../ai/types.ts";
import { cvFileName } from "../cv/file-name.ts";
import { buildCvPdf } from "../cv/pdf.ts";
import { db } from "../db/client.ts";
import { jobSuggestions, jobs, profiles } from "../db/schema.ts";
import { createDownloadUrl, uploadFile } from "../storage/s3.ts";
import { errorMessage, log, startOfTodayUtc } from "../utils/helpers.ts";
import { getUserId } from "./core/auth.ts";
import { ApiError, json, withErrors, type ApiEvent } from "./core/with-errors.ts";

function readJobId(event: ApiEvent): number {
  const jobId = Number(event.pathParameters?.jobId);
  if (!Number.isInteger(jobId) || jobId <= 0) {
    throw new ApiError(400, "INVALID_JOB_ID");
  }
  return jobId;
}

function tailoredCvKey(userId: string, jobId: number): string {
  return `${userId}/tailored/${jobId}.pdf`;
}

async function findTarget(userId: string, jobId: number) {
  const [target] = await db
    .select({
      title: jobs.title,
      company: jobs.company,
      description: jobs.description,
      tailoredCvPath: jobSuggestions.tailoredCvPath,
      cvText: profiles.cvText,
      cvContact: profiles.cvContact,
    })
    .from(jobSuggestions)
    .innerJoin(jobs, eq(jobs.id, jobSuggestions.jobId))
    .innerJoin(profiles, eq(profiles.id, jobSuggestions.userId))
    .where(and(eq(jobSuggestions.userId, userId), eq(jobSuggestions.jobId, jobId)));

  return target;
}

async function countTailoredToday(userId: string): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(jobSuggestions)
    .where(and(eq(jobSuggestions.userId, userId), gte(jobSuggestions.tailoredAt, startOfTodayUtc())));

  return row?.total ?? 0;
}

export const tailorCv = withErrors(async (event) => {
  const userId = await getUserId(event);
  const jobId = readJobId(event);

  const target = await findTarget(userId, jobId);
  if (target === undefined) {
    throw new ApiError(404, "JOB_NOT_FOUND");
  }
  if (target.cvText === null || target.cvContact === null) {
    throw new ApiError(409, "CV_MISSING");
  }

  const fileName = cvFileName(target.cvContact.name, target.title);

  if (target.tailoredCvPath !== null) {
    const downloadUrl = await createDownloadUrl(target.tailoredCvPath, fileName);
    return json(200, { downloadUrl, fileName, reused: true, changes: [], removed: [] });
  }

  const tailoredToday = await countTailoredToday(userId);
  if (tailoredToday >= AI_QUOTA.tailorsPerUserPerDay) {
    throw new ApiError(429, "TAILOR_QUOTA_REACHED");
  }

  const startedAt = Date.now();
  const ai = createAi();
  let result;
  try {
    result = await ai.tailorCv({
      cvText: target.cvText,
      job: { title: target.title, company: target.company, description: target.description ?? "" },
    });
  } catch (error) {
    if (error instanceof AiAccountError) {
      log("error", "tailor_ai_unavailable", { code: error.code });
      throw new ApiError(503, "AI_UNAVAILABLE");
    }
    log("warn", "tailor_failed", { jobId, detail: errorMessage(error) });
    throw new ApiError(502, "TAILOR_FAILED");
  }

  const pdf = await buildCvPdf(result.cv, target.cvContact);
  const key = tailoredCvKey(userId, jobId);
  await uploadFile(key, pdf, "application/pdf");

  await db
    .update(jobSuggestions)
    .set({ tailoredCvPath: key, tailoredAt: new Date() })
    .where(and(eq(jobSuggestions.userId, userId), eq(jobSuggestions.jobId, jobId)));

  log("info", "cv_tailored", { jobId, durationMs: Date.now() - startedAt, removed: result.removed.length });

  const downloadUrl = await createDownloadUrl(key, fileName);
  return json(200, { downloadUrl, fileName, reused: false, changes: result.cv.changes, removed: result.removed });
});

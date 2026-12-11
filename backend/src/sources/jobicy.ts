import { z } from "zod";
import {
  cleanCurrency,
  cleanDate,
  cleanSalary,
  cleanText,
  htmlToPlainText,
  safeUrl,
} from "./clean.ts";
import { fetchJson, sleep } from "../utils/helpers.ts";
import { FETCH_TIMEOUT_MS, JOBICY, LIMITS } from "./constants.ts";
import type { FetchResult, JobSource, NewJob, SkippedJob } from "./types.ts";

const numberOrString = z.union([z.number(), z.string()]);

const jobicyResponse = z.object({
  jobs: z.array(z.unknown()),
  hasMore: z.boolean().optional(),
  nextCursor: z.string().nullable().optional(),
});

const jobicyJob = z.object({
  id: numberOrString,
  url: z.string(),
  jobTitle: z.string(),
  companyName: z.string(),
  companyLogo: z.string().optional(),
  jobIndustry: z.array(z.string()).optional(),
  jobType: z.array(z.string()).optional(),
  jobGeo: z.string().optional(),
  jobLevel: z.string().optional(),
  jobExcerpt: z.string().optional(),
  jobDescription: z.string().optional(),
  pubDate: z.string().optional(),
  expiryDate: z.string().optional(),
  salaryMin: numberOrString.optional(),
  salaryMax: numberOrString.optional(),
  salaryCurrency: z.string().optional(),
  salaryPeriod: z.string().optional(),
});

type JobicyJob = z.infer<typeof jobicyJob>;

function toJob(raw: JobicyJob): NewJob | Omit<SkippedJob, "sourceJobId"> {
  const sourceJobId = cleanText(String(raw.id), LIMITS.sourceJobId);
  const title = cleanText(raw.jobTitle, LIMITS.title);
  const company = cleanText(raw.companyName, LIMITS.company);
  const url = safeUrl(raw.url);

  if (!sourceJobId) return { reason: "MISSING_ID" };
  if (!title) return { reason: "MISSING_TITLE" };
  if (!company) return { reason: "MISSING_COMPANY" };
  if (!url) return { reason: "UNSAFE_URL", detail: String(raw.url).slice(0, 100) };

  const { salaryMin, salaryMax } = cleanSalary(raw.salaryMin, raw.salaryMax);
  const hasSalary = salaryMin !== null || salaryMax !== null;

  return {
    source: "jobicy",
    sourceJobId,
    title,
    company,
    description: htmlToPlainText(raw.jobDescription, LIMITS.description),
    location: cleanText(raw.jobGeo, LIMITS.location),
    workMode: "remote",
    salaryMin,
    salaryMax,
    salaryCurrency: hasSalary ? cleanCurrency(raw.salaryCurrency) : null,
    salaryPeriod: hasSalary ? cleanText(raw.salaryPeriod, LIMITS.short) : null,
    url,
    extra: {
      level: cleanText(raw.jobLevel, LIMITS.short),
      jobType: raw.jobType?.map((t) => cleanText(t, LIMITS.short)).filter(Boolean) ?? [],
      industry: raw.jobIndustry?.map((t) => cleanText(t, LIMITS.short)).filter(Boolean) ?? [],
      logo: safeUrl(raw.companyLogo),
      excerpt: cleanText(raw.jobExcerpt, LIMITS.excerpt),
      publishedAt: cleanDate(raw.pubDate),
      expiresAt: cleanDate(raw.expiryDate),
    },
  };
}

function readPage(items: unknown[], jobs: NewJob[], skipped: SkippedJob[]) {
  for (const item of items) {
    const parsed = jobicyJob.safeParse(item);
    const id = String((item as { id?: unknown })?.id ?? "?");
    if (!parsed.success) {
      skipped.push({ sourceJobId: id, reason: "INVALID_SHAPE", detail: z.prettifyError(parsed.error) });
      continue;
    }
    const job = toJob(parsed.data);
    if ("reason" in job) skipped.push({ sourceJobId: id, ...job });
    else jobs.push(job);
  }
}

export const jobicy: JobSource = {
  name: "jobicy",

  async fetchJobs(): Promise<FetchResult> {
    const jobs: NewJob[] = [];
    const skipped: SkippedJob[] = [];
    let url: string | null = JOBICY.apiUrl;

    for (let page = 1; url; page++) {
      if (page > JOBICY.maxPages) return { jobs, skipped, stoppedEarly: { reason: "PAGE_CAP_REACHED", detail: `${JOBICY.maxPages} pages` } };
      if (page > 1) await sleep(JOBICY.pauseMs);

      let body;
      try {
        body = jobicyResponse.parse(await fetchJson(url, FETCH_TIMEOUT_MS));
      } catch (err) {
        if (page === 1) throw err;
        return { jobs, skipped, stoppedEarly: { reason: "PAGE_FAILED", detail: `page ${page}: ${err instanceof Error ? err.message : String(err)}` } };
      }

      readPage(body.jobs, jobs, skipped);
      url = body.hasMore && body.nextCursor ? `${JOBICY.apiUrl}&cursor=${encodeURIComponent(body.nextCursor)}` : null;
    }

    return { jobs, skipped };
  },
};

import { z } from "zod";
import {
  LIMITS,
  cleanCurrency,
  cleanDate,
  cleanSalary,
  cleanText,
  fetchJson,
  htmlToPlainText,
  safeUrl,
} from "./clean.ts";
import type { FetchResult, JobSource, NewJob, SkippedJob } from "./types.ts";

const API_URL = "https://jobicy.com/api/jobs?count=100&industry=engineering";

const numberOrString = z.union([z.number(), z.string()]);

const jobicyResponse = z.object({ jobs: z.array(z.unknown()) });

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

function toJob(raw: JobicyJob): NewJob | string {
  const sourceJobId = cleanText(String(raw.id), LIMITS.short);
  const title = cleanText(raw.jobTitle, LIMITS.title);
  const company = cleanText(raw.companyName, LIMITS.company);
  const url = safeUrl(raw.url);

  if (!sourceJobId) return "missing id";
  if (!title) return "missing title";
  if (!company) return "missing company";
  if (!url) return `unsafe or invalid url: ${String(raw.url).slice(0, 100)}`;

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

export const jobicy: JobSource = {
  name: "jobicy",

  async fetchJobs(): Promise<FetchResult> {
    const body = jobicyResponse.parse(await fetchJson(API_URL));
    const jobs: NewJob[] = [];
    const skipped: SkippedJob[] = [];
    
    for (const item of body.jobs) {
      const parsed = jobicyJob.safeParse(item);
      const id = String((item as { id?: unknown })?.id ?? "?");
      if (!parsed.success) {
        skipped.push({ sourceJobId: id, reason: z.prettifyError(parsed.error) });
        continue;
      }
      const job = toJob(parsed.data);
      if (typeof job === "string") skipped.push({ sourceJobId: id, reason: job });
      else jobs.push(job);
    }

    return { jobs, skipped };
  },
};

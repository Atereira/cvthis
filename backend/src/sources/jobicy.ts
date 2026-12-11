import { z } from "zod";
import { buildUrl, fetchJson } from "../utils/helpers.ts";
import {
  cleanCurrency,
  cleanDate,
  cleanList,
  cleanSalary,
  cleanText,
  htmlToPlainText,
  safeUrl,
  splitPlaces,
} from "./core/clean.ts";
import { FETCH_TIMEOUT_MS, JOBICY, LIMITS } from "./config.ts";
import { canApplyFromHere } from "./core/filters.ts";
import { defineSource, keep, readId, skip } from "./core/pipeline.ts";
import type { Keep, Skip } from "./core/types.ts";

const numberOrString = z.union([z.number(), z.string()]);

const pageSchema = z.object({
  jobs: z.array(z.unknown()),
  hasMore: z.boolean().optional(),
  nextCursor: z.string().nullish(),
});

const jobSchema = z.object({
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

type JobicyJob = z.infer<typeof jobSchema>;

function toJob(raw: JobicyJob): Keep | Skip {
  const sourceJobId = cleanText(String(raw.id), LIMITS.sourceJobId);
  const title = cleanText(raw.jobTitle, LIMITS.title);
  const company = cleanText(raw.companyName, LIMITS.company);
  const url = safeUrl(raw.url);

  if (!sourceJobId) {
    return skip("MISSING_ID");
  }
  if (!title) {
    return skip("MISSING_TITLE");
  }
  if (!company) {
    return skip("MISSING_COMPANY");
  }
  if (!url) {
    return skip("UNSAFE_URL", raw.url.slice(0, 100));
  }

  const { salaryMin, salaryMax } = cleanSalary(raw.salaryMin, raw.salaryMax);
  const hasSalary = salaryMin !== null || salaryMax !== null;

  return keep({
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
      jobType: cleanList(raw.jobType, LIMITS.short),
      industry: cleanList(raw.jobIndustry, LIMITS.short),
      logo: safeUrl(raw.companyLogo),
      excerpt: cleanText(raw.jobExcerpt, LIMITS.excerpt),
      publishedAt: cleanDate(raw.pubDate),
      expiresAt: cleanDate(raw.expiryDate),
    },
  });
}

export const jobicy = defineSource<JobicyJob>({
  name: "jobicy",
  maxPages: JOBICY.maxPages,
  pauseMs: JOBICY.pauseMs,

  async fetchPage(cursor) {
    const url = buildUrl(JOBICY.baseUrl, { ...JOBICY.params, cursor });
    const json = await fetchJson(url, FETCH_TIMEOUT_MS);
    const body = pageSchema.parse(json);

    let next: string | null = null;
    if (body.hasMore && body.nextCursor) {
      next = body.nextCursor;
    }

    return { items: body.jobs, next };
  },

  schema: jobSchema,
  idOf: (item) => readId(item, "id"),

  filters: [canApplyFromHere((job) => splitPlaces(job.jobGeo))],

  toJob,
});

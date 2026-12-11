import { z } from "zod";
import { buildUrl, fetchJson } from "../utils/helpers.ts";
import {
  cleanCurrency,
  cleanList,
  cleanSalary,
  cleanText,
  cleanUnixDate,
  htmlToPlainText,
  safeUrl,
} from "./core/clean.ts";
import { FETCH_TIMEOUT_MS, HIMALAYAS, LIMITS } from "./config.ts";
import { canApplyFromHere, inCategories, postedWithinHours } from "./core/filters.ts";
import { defineSource, keep, readId, skip } from "./core/pipeline.ts";
import type { Keep, Skip } from "./core/types.ts";

const pageSchema = z.object({ jobs: z.array(z.unknown()) });

const textList = z.array(z.string()).nullish();

const jobSchema = z.object({
  guid: z.string(),
  applicationLink: z.string(),
  title: z.string(),
  companyName: z.string(),
  companyLogo: z.string().nullish(),
  excerpt: z.string().nullish(),
  description: z.string().nullish(),
  employmentType: z.string().nullish(),
  seniority: textList,
  locationRestrictions: textList,
  categories: textList,
  parentCategories: textList,
  minSalary: z.number().nullish(),
  maxSalary: z.number().nullish(),
  currency: z.string().nullish(),
  salaryPeriod: z.string().nullish(),
  pubDate: z.number(),
  expiryDate: z.number().nullish(),
});

type HimalayasJob = z.infer<typeof jobSchema>;

function toJob(raw: HimalayasJob): Keep | Skip {
  const sourceJobId = cleanText(raw.guid, LIMITS.sourceJobId);
  const title = cleanText(raw.title, LIMITS.title);
  const company = cleanText(raw.companyName, LIMITS.company);
  const url = safeUrl(raw.applicationLink);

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
    return skip("UNSAFE_URL", raw.applicationLink.slice(0, 100));
  }

  const { salaryMin, salaryMax } = cleanSalary(raw.minSalary, raw.maxSalary);
  const hasSalary = salaryMin !== null || salaryMax !== null;
  const locations = cleanList(raw.locationRestrictions, LIMITS.short);
  let location = "Worldwide";
  if (locations.length > 0) {
    location = locations.join(", ").slice(0, LIMITS.location);
  }

  return keep({
    source: "himalayas",
    sourceJobId,
    title,
    company,
    description: htmlToPlainText(raw.description, LIMITS.description),
    location,
    workMode: "remote",
    salaryMin,
    salaryMax,
    salaryCurrency: hasSalary ? cleanCurrency(raw.currency) : null,
    salaryPeriod: hasSalary ? cleanText(raw.salaryPeriod, LIMITS.short) : null,
    url,
    extra: {
      level: cleanList(raw.seniority, LIMITS.short),
      jobType: cleanText(raw.employmentType, LIMITS.short),
      categories: cleanList(raw.categories, LIMITS.short),
      industry: cleanList(raw.parentCategories, LIMITS.short),
      logo: safeUrl(raw.companyLogo),
      excerpt: cleanText(raw.excerpt, LIMITS.excerpt),
      publishedAt: cleanUnixDate(raw.pubDate),
      expiresAt: cleanUnixDate(raw.expiryDate),
    },
  });
}

export const himalayas = defineSource<HimalayasJob>({
  name: "himalayas",
  maxPages: HIMALAYAS.maxPages,
  pauseMs: HIMALAYAS.pauseMs,

  async fetchPage(token) {
    const page = typeof token === "number" ? token : 1;
    const url = buildUrl(HIMALAYAS.baseUrl, { ...HIMALAYAS.params, page });
    const json = await fetchJson(url, FETCH_TIMEOUT_MS);
    const body = pageSchema.parse(json);
    return { items: body.jobs, next: page + 1 };
  },

  schema: jobSchema,
  idOf: (item) => readId(item, "guid"),

  filters: [
    postedWithinHours(HIMALAYAS.lookbackHours, (job) => job.pubDate),
    inCategories(HIMALAYAS.categories, (job) => job.parentCategories),
    canApplyFromHere((job) => job.locationRestrictions ?? []),
  ],
  stopWhenWholePageIs: "TOO_OLD",

  toJob,
});

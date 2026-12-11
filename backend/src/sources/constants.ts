export const FETCH_TIMEOUT_MS = 15_000;

export const LIMITS = {
  sourceJobId: 300,
  title: 300,
  company: 200,
  location: 300,
  description: 20_000,
  excerpt: 1_000,
  short: 50,
  salary: 10_000_000,
};

export const JOBICY = {
  apiUrl: "https://jobicy.com/api/jobs?count=100&industry=engineering",
  maxPages: 20,
  pauseMs: 1_000,
};

export const SKIP_REASONS = [
  "INVALID_SHAPE",
  "MISSING_ID",
  "MISSING_TITLE",
  "MISSING_COMPANY",
  "UNSAFE_URL",
] as const;

export const STOP_REASONS = ["PAGE_CAP_REACHED", "PAGE_FAILED"] as const;

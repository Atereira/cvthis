export const CAN_APPLY_FROM = ["Bulgaria", "Europe", "EU", "EMEA", "Worldwide", "Anywhere"];

export const JOBICY = {
  baseUrl: "https://jobicy.com/api/jobs",
  params: { count: 100, industry: "engineering", geo: "bulgaria" },
  maxPages: 20,
  pauseMs: 1_000,
};

export const HIMALAYAS = {
  baseUrl: "https://himalayas.app/jobs/api/search",
  params: { country: "Bulgaria", sort: "recent" },
  maxPages: 20,
  pauseMs: 1_000,
  lookbackHours: 26,
  categories: ["Developer"],
};

export const FETCH_TIMEOUT_MS = 15_000;

export const DATE_YEARS = { min: 2000, max: 2100 };

export const LIMITS = {
  sourceJobId: 300,
  title: 300,
  company: 200,
  location: 4_000,
  description: 20_000,
  excerpt: 1_000,
  short: 50,
  salary: 10_000_000,
};

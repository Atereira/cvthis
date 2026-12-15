import { z } from "zod";

export const suggestionSchema = z.object({
  jobId: z.number(),
  title: z.string(),
  company: z.string(),
  url: z.string(),
  location: z.string().nullable(),
  workMode: z.string().nullable(),
  salaryMin: z.number().nullable(),
  salaryMax: z.number().nullable(),
  salaryCurrency: z.string().nullable(),
  score: z.number().nullable(),
  summary: z.string().nullable(),
  matched: z.array(z.string()).nullable(),
  missing: z.array(z.string()).nullable(),
  status: z.string(),
  tailored: z.boolean(),
});

export const suggestionsResponseSchema = z.object({
  suggestions: z.array(suggestionSchema),
});

export type Suggestion = z.infer<typeof suggestionSchema>;

export const tailorResponseSchema = z.object({
  downloadUrl: z.url(),
  fileName: z.string(),
  reused: z.boolean(),
  changes: z.array(z.string()),
  removed: z.array(z.string()),
});

export type TailorResponse = z.infer<typeof tailorResponseSchema>;

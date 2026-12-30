import { z } from "zod";

export const uploadFormResponseSchema = z.object({
  upload: z.object({
    url: z.url(),
    fields: z.record(z.string(), z.string()),
  }),
  maxBytes: z.number().int().positive(),
});

export const contactSchema = z.object({
  name: z.string(),
  email: z.string().optional(),
  phone: z.string().optional(),
  location: z.string().optional(),
  links: z.array(z.object({ label: z.string(), url: z.string() })),
});

export const parsedCvSchema = z.object({
  cvText: z.string(),
  contact: contactSchema,
  techStack: z.array(z.string()),
});

export type UploadForm = z.infer<typeof uploadFormResponseSchema>["upload"];
export type Contact = z.infer<typeof contactSchema>;
export type ParsedCv = z.infer<typeof parsedCvSchema>;

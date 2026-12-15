import { z } from "zod";

const envSchema = z.object({
  VITE_SUPABASE_URL: z.url(),
  VITE_SUPABASE_PUBLISHABLE_KEY: z.string().startsWith("sb_publishable_"),
  VITE_API_URL: z.url(),
  VITE_S3_PROXY_PATH: z.string().startsWith("/").optional(),
});

const parsed = envSchema.safeParse(import.meta.env);

if (!parsed.success) {
  const problems = parsed.error.issues.map((issue) => issue.path.join(".")).join(", ");
  throw new Error(`Invalid frontend env (check frontend/.env): ${problems}`);
}

export const env = parsed.data;

import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL_APP: z.url({ protocol: /^postgres(ql)?$/ }),
  AI_PROVIDER: z.enum(["openai"]),
  OPENAI_API_KEY: z.string().min(1),
  SUPABASE_URL: z.url({ protocol: /^https$/ }),
  API_PORT: z.coerce.number().int().default(4000),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const problems = parsed.error.issues
    .map((issue) => `  ${issue.path.join(".")}: ${issue.message}`)
    .join("\n");

  throw new Error(`Invalid environment variables (check backend/.env):\n${problems}`);
}

export const env = parsed.data;

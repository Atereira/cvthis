import { z } from "zod";

function emptyToUndefined(value: unknown) {
  if (value === "") {
    return undefined;
  }
  return value;
}

const envSchema = z.object({
  DATABASE_URL_APP: z.url({ protocol: /^postgres(ql)?$/ }),
  AI_PROVIDER: z.enum(["openai"]),
  OPENAI_API_KEY: z.string().min(1),
  SUPABASE_URL: z.url({ protocol: /^https$/ }),
  API_PORT: z.coerce.number().int().default(4000),
  FRONTEND_ORIGIN: z.url({ protocol: /^https?$/ }).default("http://localhost:5173"),
  S3_BUCKET: z.string().regex(/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/),
  S3_ENDPOINT: z.preprocess(emptyToUndefined, z.url({ protocol: /^https?$/ }).optional()),
  S3_CA_CERT: z.preprocess(emptyToUndefined, z.string().optional()),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const problems = parsed.error.issues
    .map((issue) => `  ${issue.path.join(".")}: ${issue.message}`)
    .join("\n");

  throw new Error(`Invalid environment variables (check backend/.env):\n${problems}`);
}

export const env = parsed.data;

export type S3EmulatorSettings = {
  endpoint: string;
  certificatePath: string;
};

function readS3Emulator(): S3EmulatorSettings | undefined {
  if (env.S3_ENDPOINT === undefined) {
    return undefined;
  }

  if (env.S3_CA_CERT === undefined) {
    throw new Error("Invalid environment variables (check backend/.env):\n  S3_CA_CERT: required when S3_ENDPOINT is set");
  }

  return { endpoint: env.S3_ENDPOINT, certificatePath: env.S3_CA_CERT };
}

export const s3Emulator = readS3Emulator();

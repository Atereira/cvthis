import { GetParametersCommand, SSMClient } from "@aws-sdk/client-ssm";
import { z } from "zod";

const SECRET_PARAMETERS = {
  DATABASE_URL_APP: "DATABASE_URL_APP_PARAMETER",
  OPENAI_API_KEY: "OPENAI_API_KEY_PARAMETER",
};

type WantedSecret = {
  variable: string;
  parameterName: string;
};

function emptyToUndefined(value: unknown) {
  if (value === "") {
    return undefined;
  }
  return value;
}

const envSchema = z.object({
  DATABASE_URL_APP: z.url({ protocol: /^postgres(ql)?$/ }),
  AI_PROVIDER: z.enum(["openai", "fake"]),
  OPENAI_API_KEY: z.string().min(1),
  SUPABASE_URL: z.url({ protocol: /^https$/ }),
  API_PORT: z.coerce.number().int().default(4000),
  S3_BUCKET: z.string().regex(/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/),
  S3_ENDPOINT: z.preprocess(emptyToUndefined, z.url({ protocol: /^https?$/ }).optional()),
  S3_CA_CERT: z.preprocess(emptyToUndefined, z.string().optional()),
});

function findWantedSecrets(): WantedSecret[] {
  const wanted: WantedSecret[] = [];
  for (const [variable, nameVariable] of Object.entries(SECRET_PARAMETERS)) {
    const parameterName = process.env[nameVariable];
    if (parameterName !== undefined && parameterName !== "") {
      wanted.push({ variable, parameterName });
    }
  }
  return wanted;
}

async function readSecretsFromParameterStore(): Promise<Record<string, string>> {
  const wanted = findWantedSecrets();
  if (wanted.length === 0) {
    return {};
  }

  const client = new SSMClient({});
  const command = new GetParametersCommand({
    Names: wanted.map((secret) => secret.parameterName),
    WithDecryption: true,
  });
  const response = await client.send(command);
  const parameters = response.Parameters ?? [];

  const secrets: Record<string, string> = {};
  for (const secret of wanted) {
    const parameter = parameters.find((found) => found.Name === secret.parameterName);
    if (parameter === undefined || parameter.Value === undefined) {
      throw new Error(`Missing in Parameter Store: ${secret.parameterName} (for ${secret.variable})`);
    }
    secrets[secret.variable] = parameter.Value;
  }
  return secrets;
}

const secrets = await readSecretsFromParameterStore();
const parsed = envSchema.safeParse({ ...process.env, ...secrets });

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

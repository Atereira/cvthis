import { CorsRule, HttpMethods } from "aws-cdk-lib/aws-s3";

export const corsRule: CorsRule = {
  allowedMethods: [HttpMethods.POST],
  allowedOrigins: ["http://localhost:5173"],
  maxAge: 60,
};

// Parameter Store paths of the secrets
export const secretParameters = {
  databaseUrl: "/job-agent/database-url",
  openaiApiKey: "/job-agent/openai-api-key",
};

export const supabaseUrl = "https://jyqynwhxmyezmjxpjdqu.supabase.co";

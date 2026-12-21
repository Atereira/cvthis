import { Duration } from "aws-cdk-lib/core";
import { CorsHttpMethod, CorsPreflightOptions } from "aws-cdk-lib/aws-apigatewayv2";
import { CorsRule, HttpMethods } from "aws-cdk-lib/aws-s3";

const frontendOrigin = "http://localhost:5173";

export const corsRule: CorsRule = {
  allowedMethods: [HttpMethods.POST],
  allowedOrigins: [frontendOrigin],
  maxAge: 60,
};

export const apiCors: CorsPreflightOptions = {
  allowOrigins: [frontendOrigin],
  allowMethods: [CorsHttpMethod.GET, CorsHttpMethod.POST, CorsHttpMethod.PUT],
  allowHeaders: ["authorization", "content-type"],
  maxAge: Duration.minutes(10),
};

// Parameter Store paths of the secrets
export const secretParameters = {
  databaseUrl: "/job-agent/database-url",
  openaiApiKey: "/job-agent/openai-api-key",
};

export const supabaseUrl = "https://jyqynwhxmyezmjxpjdqu.supabase.co";

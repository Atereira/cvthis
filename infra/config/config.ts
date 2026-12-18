import { CorsRule, HttpMethods } from "aws-cdk-lib/aws-s3";

export const corsRule: CorsRule = {
  allowedMethods: [HttpMethods.POST],
  allowedOrigins: ["http://localhost:5173"],
  maxAge: 60,
};

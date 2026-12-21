import * as cdk from "aws-cdk-lib/core";
import { Construct } from "constructs";
import { Code, Function, Runtime } from "aws-cdk-lib/aws-lambda";
import { HttpLambdaIntegration } from "aws-cdk-lib/aws-apigatewayv2-integrations";
import { HttpApi, HttpMethod } from "aws-cdk-lib/aws-apigatewayv2";
import { BlockPublicAccess, Bucket } from "aws-cdk-lib/aws-s3";
import { corsRule, supabaseUrl, secretParameters } from "../config/config";
import { NodejsFunction, OutputFormat } from "aws-cdk-lib/aws-lambda-nodejs";
import { StringParameter } from "aws-cdk-lib/aws-ssm";

export class JobAgentStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const bucket = new Bucket(this, "cvBucket", {
      blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
      cors: [corsRule],
      autoDeleteObjects: true,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    const hello = new Function(this, "HelloHandler", {
      runtime: Runtime.NODEJS_24_X,
      code: Code.fromAsset("lambda"),
      handler: "hello.handler",
    });

    const getSuggestionsHandler = new NodejsFunction(
      this,
      "suggestions-function",
      {
        entry: "../backend/src/api/suggestions.ts",
        depsLockFilePath: "../backend/package-lock.json",
        bundling: {
          format: OutputFormat.ESM,
        },
        handler: "getSuggestions",
        environment: {
          AI_PROVIDER: "fake",
          SUPABASE_URL: supabaseUrl,
          S3_BUCKET: bucket.bucketName,
          DATABASE_URL_APP_PARAMETER: secretParameters.databaseUrl,
          OPENAI_API_KEY_PARAMETER: secretParameters.openaiApiKey,
        },
      },
    );

    const databaseUrlParameter =
      StringParameter.fromSecureStringParameterAttributes(
        this,
        "database-url-parameter",
        { parameterName: secretParameters.databaseUrl },
      );
    databaseUrlParameter.grantRead(getSuggestionsHandler);

    const openaiApiKeyParameter =
      StringParameter.fromSecureStringParameterAttributes(
        this,
        "openai-api-key-parameter",
        { parameterName: secretParameters.openaiApiKey },
      );
    openaiApiKeyParameter.grantRead(getSuggestionsHandler);

    const httpApi = new HttpApi(this, "HttpApi");
    const jobAgentHandlerIntegration = new HttpLambdaIntegration(
      "job-agent-handler",
      hello,
    );

    const getSuggestionsIntegration = new HttpLambdaIntegration(
      "suggestions-integration",
      getSuggestionsHandler,
    );

    httpApi.addRoutes({
      path: "/hello",
      methods: [HttpMethod.GET],
      integration: jobAgentHandlerIntegration,
    });

    httpApi.addRoutes({
      path: "/suggestions",
      methods: [HttpMethod.GET],
      integration: getSuggestionsIntegration,
    });

    new cdk.CfnOutput(this, "ApiUrl", { value: httpApi.url! });
  }
}

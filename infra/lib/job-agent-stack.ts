import * as cdk from "aws-cdk-lib/core";
import { Construct } from "constructs";
import { Code, Function, Runtime } from "aws-cdk-lib/aws-lambda";
import { HttpLambdaIntegration } from "aws-cdk-lib/aws-apigatewayv2-integrations";
import { HttpApi, HttpMethod } from "aws-cdk-lib/aws-apigatewayv2";
import { BlockPublicAccess, Bucket } from "aws-cdk-lib/aws-s3";
import { corsRule } from "../config/config";
import { NodejsFunction, OutputFormat } from "aws-cdk-lib/aws-lambda-nodejs";

export class JobAgentStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const hello = new Function(this, "HelloHandler", {
      runtime: Runtime.NODEJS_24_X,
      code: Code.fromAsset("lambda"),
      handler: "hello.handler",
    });

    new NodejsFunction(this, "get-suggestions-handler", {
      entry: "../backend/src/api/suggestions.ts",
      depsLockFilePath: "../backend/package-lock.json",
      bundling: {
        format: OutputFormat.ESM,
      },
    });

    const httpApi = new HttpApi(this, "HttpApi");
    const jobAgentHandlerIntegration = new HttpLambdaIntegration(
      "job-agent-handler",
      hello,
    );

    httpApi.addRoutes({
      path: "/hello",
      methods: [HttpMethod.GET],
      integration: jobAgentHandlerIntegration,
    });

    const bucket = new Bucket(this, "cvBucket", {
      blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
      cors: [corsRule],
      autoDeleteObjects: true,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    new cdk.CfnOutput(this, "ApiUrl", { value: httpApi.url! });
  }
}

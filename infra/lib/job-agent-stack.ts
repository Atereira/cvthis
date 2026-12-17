import * as cdk from "aws-cdk-lib/core";
import { Construct } from "constructs";
import { Code, Function, Runtime } from "aws-cdk-lib/aws-lambda";
import { HttpLambdaIntegration } from "aws-cdk-lib/aws-apigatewayv2-integrations";
import { HttpApi, HttpMethod } from "aws-cdk-lib/aws-apigatewayv2";

export class JobAgentStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const hello = new Function(this, "HelloHandler", {
      runtime: Runtime.NODEJS_24_X,
      code: Code.fromAsset("lambda"),
      handler: "hello.handler",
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

    new cdk.CfnOutput(this, "ApiUrl", { value: httpApi.url! });
  }
}

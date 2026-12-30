import * as cdk from "aws-cdk-lib/core";
import { Construct } from "constructs";
import { HttpLambdaIntegration } from "aws-cdk-lib/aws-apigatewayv2-integrations";
import { CfnStage, HttpApi, HttpMethod } from "aws-cdk-lib/aws-apigatewayv2";
import { BlockPublicAccess, Bucket } from "aws-cdk-lib/aws-s3";
import {
  apiCors,
  corsRule,
  supabaseUrl,
  secretParameters,
} from "../config/config";
import { NodejsFunction, OutputFormat } from "aws-cdk-lib/aws-lambda-nodejs";
import { StringParameter } from "aws-cdk-lib/aws-ssm";
import { LambdaInvoke } from "aws-cdk-lib/aws-scheduler-targets";
import { Schedule, ScheduleExpression } from "aws-cdk-lib/aws-scheduler";
import { Topic } from "aws-cdk-lib/aws-sns";
import { EmailSubscription } from "aws-cdk-lib/aws-sns-subscriptions";
import { SnsAction } from "aws-cdk-lib/aws-cloudwatch-actions";
import { TreatMissingData } from "aws-cdk-lib/aws-cloudwatch";
import { LogGroup, RetentionDays } from "aws-cdk-lib/aws-logs";

export class JobAgentStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const bucket = new Bucket(this, "cvBucket", {
      blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
      cors: [corsRule],
      autoDeleteObjects: true,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    const lambdaEnvironment = {
      AI_PROVIDER: "openai",
      SUPABASE_URL: supabaseUrl,
      S3_BUCKET: bucket.bucketName,
      DATABASE_URL_APP_PARAMETER: secretParameters.databaseUrl,
      OPENAI_API_KEY_PARAMETER: secretParameters.openaiApiKey,
    };

    const lambdaBundling = {
      format: OutputFormat.ESM,
      banner:
        "import { createRequire as bannerCreateRequire } from 'module'; const require = bannerCreateRequire(import.meta.url);",
    };

    const getSuggestionsLogGroup = new LogGroup(this, "suggestions-function-logs", {
      retention: RetentionDays.ONE_WEEK,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    })

    const getSuggestionsHandler = new NodejsFunction(
      this,
      "suggestions-function",
      {
        entry: "../backend/src/api/suggestions.ts",
        depsLockFilePath: "../backend/package-lock.json",
        bundling: lambdaBundling,
        handler: "getSuggestions",
        timeout: cdk.Duration.seconds(10),
        environment: lambdaEnvironment,
        memorySize: 512,
        logGroup: getSuggestionsLogGroup,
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

    const uploadFormHandlerLogGroup = new LogGroup(
      this,
      "upload-form-function-logs",
      {
        retention: RetentionDays.ONE_WEEK,
        removalPolicy: cdk.RemovalPolicy.DESTROY,
      },
    );
  
    const uploadFormHandler = new NodejsFunction(this, "upload-form-function", {
      entry: "../backend/src/api/profile.ts",
      depsLockFilePath: "../backend/package-lock.json",
      bundling: lambdaBundling,
      handler: "createCvUploadForm",
      timeout: cdk.Duration.seconds(10),
      environment: lambdaEnvironment,
      memorySize: 512,
      logGroup: uploadFormHandlerLogGroup,
    });
    databaseUrlParameter.grantRead(uploadFormHandler);
    openaiApiKeyParameter.grantRead(uploadFormHandler);
    bucket.grantPut(uploadFormHandler);

    const parseCvHandlerLogGroup = new LogGroup(
      this,
      "parse-cv-function-logs",
      {
        retention: RetentionDays.ONE_WEEK,
        removalPolicy: cdk.RemovalPolicy.DESTROY,
      },
    );

    const parseCvHandler = new NodejsFunction(this, "parse-cv-function", {
      entry: "../backend/src/api/profile.ts",
      depsLockFilePath: "../backend/package-lock.json",
      bundling: lambdaBundling,
      handler: "parseCv",
      timeout: cdk.Duration.seconds(10),
      environment: lambdaEnvironment,
      memorySize: 512,
      logGroup: parseCvHandlerLogGroup,
    });
    databaseUrlParameter.grantRead(parseCvHandler);
    openaiApiKeyParameter.grantRead(parseCvHandler);
    bucket.grantRead(parseCvHandler);

    const saveCvHandlerLogGroup = new LogGroup(this, "save-cv-function-logs", {
      retention: RetentionDays.ONE_WEEK,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    const saveCvHandler = new NodejsFunction(this, "save-cv-function", {
      entry: "../backend/src/api/profile.ts",
      depsLockFilePath: "../backend/package-lock.json",
      bundling: lambdaBundling,
      handler: "saveCv",
      timeout: cdk.Duration.seconds(10),
      environment: lambdaEnvironment,
      memorySize: 512,
      logGroup: saveCvHandlerLogGroup
    });
    databaseUrlParameter.grantRead(saveCvHandler);
    openaiApiKeyParameter.grantRead(saveCvHandler);
    bucket.grantDelete(saveCvHandler);

    const tailorCvHandlerLogGroup = new LogGroup(this, "tailor-cv-function-logs", {
      retention: RetentionDays.ONE_WEEK,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    const tailorCvHandler = new NodejsFunction(this, "tailor-cv-function", {
      entry: "../backend/src/api/tailor.ts",
      depsLockFilePath: "../backend/package-lock.json",
      bundling: {
        ...lambdaBundling,
        nodeModules: ["pdfkit"],
        commandHooks: {
          beforeBundling: () => [],
          beforeInstall: () => [],
          afterBundling: (inputDir, outputDir) => [
            `node -e "fs.cpSync(process.argv[1], process.argv[2], { recursive: true })" "${inputDir}/assets" "${outputDir}/assets"`,
          ],
        },
      },
      handler: "tailorCv",
      timeout: cdk.Duration.seconds(29),
      environment: lambdaEnvironment,
      memorySize: 512,
      logGroup: tailorCvHandlerLogGroup
    });
    databaseUrlParameter.grantRead(tailorCvHandler);
    openaiApiKeyParameter.grantRead(tailorCvHandler);
    bucket.grantPut(tailorCvHandler);
    bucket.grantRead(tailorCvHandler);

    const dailyJobHandlerLogGroup = new LogGroup(
      this,
      "daily-job-fetch-function-logs",
      {
        retention: RetentionDays.TWO_WEEKS,
        removalPolicy: cdk.RemovalPolicy.DESTROY,
      },
    );

    const dailyJobHandler = new NodejsFunction(
      this,
      "daily-job-fetch-function",
      {
        entry: "../backend/src/jobs/daily.ts",
        depsLockFilePath: "../backend/package-lock.json",
        bundling: lambdaBundling,
        handler: "runDailyJob",
        environment: lambdaEnvironment,
        retryAttempts: 0,
        timeout: cdk.Duration.minutes(5),
        memorySize: 512,
        logGroup: dailyJobHandlerLogGroup,
      },
    );
    databaseUrlParameter.grantRead(dailyJobHandler);
    openaiApiKeyParameter.grantRead(dailyJobHandler);

    const dailyJobHandlerTarget = new LambdaInvoke(dailyJobHandler)

    new Schedule(this,"DailyJobSchedule", {
      schedule: ScheduleExpression.cron({
        minute: "0",
        hour: "7",
        timeZone: cdk.TimeZone.EUROPE_SOFIA
      }),
      target: dailyJobHandlerTarget,
      description: "Daily fetching job entries"
    })

    const alarmTopic = new Topic(this, "daily-job-alarm-topic");
    const alarmEmail = new cdk.CfnParameter(this, "AlarmEmail");
    alarmTopic.addSubscription(new EmailSubscription(alarmEmail.valueAsString));

    const dailyJobAlarm = dailyJobHandler
      .metricErrors()
      .createAlarm(this, "DailyCronAlarm", {
        threshold: 1,
        evaluationPeriods: 1,
        treatMissingData: TreatMissingData.NOT_BREACHING,
      });
    dailyJobAlarm.addAlarmAction(new SnsAction(alarmTopic));
    

    const httpApi = new HttpApi(this, "HttpApi", {
      corsPreflight: apiCors,
    });

    const throttleApi = httpApi.defaultStage!.node.defaultChild as CfnStage;
     throttleApi.defaultRouteSettings = {
       throttlingRateLimit: 10,
       throttlingBurstLimit: 20,
     };


    const getSuggestionsIntegration = new HttpLambdaIntegration(
      "suggestions-integration",
      getSuggestionsHandler,
    );

    httpApi.addRoutes({
      path: "/suggestions",
      methods: [HttpMethod.GET],
      integration: getSuggestionsIntegration,
    });

    const uploadFormIntegration = new HttpLambdaIntegration(
      "upload-form-integration",
      uploadFormHandler,
    );
    const parseCvIntegration = new HttpLambdaIntegration(
      "parse-cv-integration",
      parseCvHandler,
    );
    const saveCvIntegration = new HttpLambdaIntegration(
      "save-cv-integration",
      saveCvHandler,
    );

    httpApi.addRoutes({
      path: "/profile/cv/upload-form",
      methods: [HttpMethod.POST],
      integration: uploadFormIntegration,
    });

    httpApi.addRoutes({
      path: "/profile/cv/parse",
      methods: [HttpMethod.POST],
      integration: parseCvIntegration,
    });

    httpApi.addRoutes({
      path: "/profile/cv",
      methods: [HttpMethod.PUT],
      integration: saveCvIntegration,
    });

    const tailorCvIntegration = new HttpLambdaIntegration(
      "tailor-cv-integration",
      tailorCvHandler,
    );

    httpApi.addRoutes({
      path: "/suggestions/{jobId}/tailor",
      methods: [HttpMethod.POST],
      integration: tailorCvIntegration,
    });

    new cdk.CfnOutput(this, "ApiUrl", { value: httpApi.url! });
  }
}

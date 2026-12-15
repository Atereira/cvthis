import { readFileSync } from "node:fs";
import { Agent } from "node:https";
import {
  CreateBucketCommand,
  GetObjectCommand,
  HeadBucketCommand,
  NoSuchKey,
  PutBucketCorsCommand,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
} from "@aws-sdk/client-s3";
import { createPresignedPost } from "@aws-sdk/s3-presigned-post";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env, s3Emulator, type S3EmulatorSettings } from "../env.ts";
import { STORAGE } from "./config.ts";

function createAwsClient(): S3Client {
  return new S3Client({ region: STORAGE.region });
}

function createEmulatorClient(emulator: S3EmulatorSettings): S3Client {
  const emulatorCertificate = readFileSync(emulator.certificatePath);
  const httpsAgentTrustingEmulator = new Agent({ ca: emulatorCertificate });

  return new S3Client({
    region: STORAGE.region,
    endpoint: emulator.endpoint,
    forcePathStyle: true,
    credentials: STORAGE.localCredentials,
    requestHandler: { httpsAgent: httpsAgentTrustingEmulator },
  });
}

function createS3Client(): S3Client {
  if (s3Emulator === undefined) {
    return createAwsClient();
  }

  return createEmulatorClient(s3Emulator);
}

const s3 = createS3Client();

export async function uploadFile(key: string, body: Uint8Array | string, contentType: string) {
  const command = new PutObjectCommand({
    Bucket: env.S3_BUCKET,
    Key: key,
    Body: body,
    ContentType: contentType,
  });

  await s3.send(command);
}

export async function createDownloadUrl(key: string, fileName?: string): Promise<string> {
  let contentDisposition: string | undefined;
  if (fileName !== undefined) {
    contentDisposition = `attachment; filename="${fileName}"`;
  }

  const command = new GetObjectCommand({
    Bucket: env.S3_BUCKET,
    Key: key,
    ResponseContentDisposition: contentDisposition,
  });

  return getSignedUrl(s3, command, { expiresIn: STORAGE.downloadLinkSeconds });
}

export type UploadForm = {
  url: string;
  fields: Record<string, string>;
};

export async function createUploadForm(key: string, contentType: string, maxBytes: number): Promise<UploadForm> {
  return createPresignedPost(s3, {
    Bucket: env.S3_BUCKET,
    Key: key,
    Fields: { "Content-Type": contentType },
    Conditions: [
      ["content-length-range", 1, maxBytes],
      ["eq", "$Content-Type", contentType],
    ],
    Expires: STORAGE.uploadLinkSeconds,
  });
}

export type StoredFile = {
  bytes: Uint8Array;
  sizeBytes: number;
};

export async function readFile(key: string): Promise<StoredFile | null> {
  const command = new GetObjectCommand({ Bucket: env.S3_BUCKET, Key: key });

  try {
    const response = await s3.send(command);
    const body = response.Body;
    if (body === undefined) {
      return null;
    }
    const bytes = await body.transformToByteArray();
    return { bytes, sizeBytes: bytes.length };
  } catch (error) {
    if (error instanceof NoSuchKey) {
      return null;
    }
    throw error;
  }
}

export async function applyBucketCors() {
  const command = new PutBucketCorsCommand({
    Bucket: env.S3_BUCKET,
    CORSConfiguration: {
      CORSRules: [
        {
          AllowedOrigins: [env.FRONTEND_ORIGIN],
          AllowedMethods: ["GET", "PUT", "POST"],
          AllowedHeaders: ["content-type"],
          MaxAgeSeconds: STORAGE.corsMaxAgeSeconds,
        },
      ],
    },
  });

  await s3.send(command);
}

export async function ensureBucket(): Promise<"exists" | "created"> {
  try {
    await s3.send(new HeadBucketCommand({ Bucket: env.S3_BUCKET }));
    return "exists";
  } catch (error) {
    const notFound = error instanceof S3ServiceException && error.$metadata.httpStatusCode === 404;
    if (!notFound) {
      throw error;
    }
  }

  const command = new CreateBucketCommand({
    Bucket: env.S3_BUCKET,
    CreateBucketConfiguration: { LocationConstraint: STORAGE.region },
  });
  await s3.send(command);

  return "created";
}

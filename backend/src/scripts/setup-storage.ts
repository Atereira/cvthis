import { env } from "../env.ts";
import { applyBucketCors, ensureBucket } from "../storage/s3.ts";
import { log } from "../utils/helpers.ts";

const result = await ensureBucket();
await applyBucketCors();

log("info", "storage_ready", { bucket: env.S3_BUCKET, result, corsOrigin: env.FRONTEND_ORIGIN });

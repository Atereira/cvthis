import { env } from "../env.ts";
import { ensureBucket } from "../storage/s3.ts";
import { log } from "../utils/helpers.ts";

const result = await ensureBucket();

log("info", "storage_ready", { bucket: env.S3_BUCKET, result });

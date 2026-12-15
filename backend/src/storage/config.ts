import type { BucketLocationConstraint } from "@aws-sdk/client-s3";

const region: BucketLocationConstraint = "eu-north-1";

export const STORAGE = {
  region,
  downloadLinkSeconds: 600,
  uploadLinkSeconds: 300,
  corsMaxAgeSeconds: 3000,
  localCredentials: {
    accessKeyId: "local",
    secretAccessKey: "local",
  },
};

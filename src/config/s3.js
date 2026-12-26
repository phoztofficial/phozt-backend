import { S3Client } from "@aws-sdk/client-s3";
import { env } from "./env.js";

// S3 client used for all image storage. Credentials come from the
// central config (.env locally, server environment in production).
export const s3 = new S3Client({
  region: env.AWS_REGION,
  credentials: {
    accessKeyId: env.AWS_ACCESS_KEY_ID,
    secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
  },
});

export const S3_BUCKET = env.S3_BUCKET_NAME;

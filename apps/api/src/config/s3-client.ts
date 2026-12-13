import { S3Client } from '@aws-sdk/client-s3';
import type { Env } from './env.js';

/** Any S3-compatible store; Garage in our containers. */
export const s3Client = (config: Env) =>
  new S3Client({
    endpoint: config.S3_ENDPOINT,
    region: config.S3_REGION,
    forcePathStyle: true,
    credentials: { accessKeyId: config.S3_ACCESS_KEY, secretAccessKey: config.S3_SECRET_KEY },
  });

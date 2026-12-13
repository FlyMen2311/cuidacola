import {
  DeleteObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  type S3Client,
} from '@aws-sdk/client-s3';
import { Injectable } from '@nestjs/common';
import { env } from '../../../config/env.js';
import { s3Client } from '../../../config/s3-client.js';
import { ErasureLedger } from '../application/erasure-ledger.port.js';

const PREFIX = 'erasures/';

/** One small object per erased person, so two erasures at once never overwrite each other. */
@Injectable()
export class S3ErasureLedger extends ErasureLedger {
  private readonly config = env();
  private readonly client: S3Client = s3Client(this.config);

  async record(userId: string, at: Date): Promise<void> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.config.S3_BUCKET,
        Key: PREFIX + userId,
        Body: JSON.stringify({ erasedAt: at.toISOString() }),
        ContentType: 'application/json',
      }),
    );
  }

  async forget(userId: string): Promise<void> {
    await this.client.send(
      new DeleteObjectCommand({ Bucket: this.config.S3_BUCKET, Key: PREFIX + userId }),
    );
  }

  async all(): Promise<string[]> {
    const ids: string[] = [];
    let token: string | undefined;
    do {
      const page = await this.client.send(
        new ListObjectsV2Command({
          Bucket: this.config.S3_BUCKET,
          Prefix: PREFIX,
          ContinuationToken: token,
        }),
      );
      for (const object of page.Contents ?? []) {
        if (object.Key) ids.push(object.Key.slice(PREFIX.length));
      }
      token = page.NextContinuationToken;
    } while (token);
    return ids;
  }
}

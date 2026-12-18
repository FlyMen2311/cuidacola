import {
  DeleteObjectCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  NoSuchKey,
  PutObjectCommand,
} from '@aws-sdk/client-s3';
import { Injectable } from '@nestjs/common';
import { env } from '../../../config/env.js';
import { s3Client } from '../../../config/s3-client.js';
import { PhotoStorage, type StoredFile } from '../application/photo-storage.port.js';

/** Any S3-compatible store; Garage in our containers. */
@Injectable()
export class S3PhotoStorage extends PhotoStorage {
  private readonly config = env();
  private readonly client = s3Client(this.config);

  async put(key: string, bytes: Uint8Array): Promise<void> {
    await this.client.send(
      new PutObjectCommand({ ...this.at(key), Body: bytes, ContentType: 'image/webp' }),
    );
  }

  async get(key: string): Promise<Uint8Array | null> {
    try {
      const found = await this.client.send(new GetObjectCommand(this.at(key)));
      return (await found.Body?.transformToByteArray()) ?? null;
    } catch (error) {
      if (error instanceof NoSuchKey) return null;
      throw error;
    }
  }

  async delete(key: string): Promise<void> {
    await this.client.send(new DeleteObjectCommand(this.at(key)));
  }

  async *list(prefix: string): AsyncIterable<StoredFile> {
    let token: string | undefined;
    do {
      const page = await this.client.send(
        new ListObjectsV2Command({
          Bucket: this.config.S3_BUCKET,
          Prefix: prefix,
          ContinuationToken: token,
        }),
      );
      for (const { Key, LastModified } of page.Contents ?? []) {
        if (Key && LastModified) yield { key: Key, modifiedAt: LastModified };
      }
      token = page.NextContinuationToken;
    } while (token);
  }

  private at(key: string) {
    return { Bucket: this.config.S3_BUCKET, Key: key };
  }
}

import {
  DeleteObjectCommand,
  GetObjectCommand,
  NoSuchKey,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { Injectable } from '@nestjs/common';
import { env } from '../../../config/env.js';
import { PhotoStorage } from '../application/photo-storage.port.js';

/** Any S3-compatible store; Garage in our containers. */
@Injectable()
export class S3PhotoStorage extends PhotoStorage {
  private readonly config = env();
  private readonly client = new S3Client({
    endpoint: this.config.S3_ENDPOINT,
    region: this.config.S3_REGION,
    forcePathStyle: true,
    credentials: {
      accessKeyId: this.config.S3_ACCESS_KEY,
      secretAccessKey: this.config.S3_SECRET_KEY,
    },
  });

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

  private at(key: string) {
    return { Bucket: this.config.S3_BUCKET, Key: key };
  }
}

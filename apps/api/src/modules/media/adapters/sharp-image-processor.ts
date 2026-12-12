import { Injectable } from '@nestjs/common';
import sharp, { type Sharp } from 'sharp';
import { ImageProcessor } from '../application/image-processor.port.js';

const SIDE = 512;
const EVIDENCE_SIDE = 1600;
// Enough for a 48-megapixel phone camera; a small file can claim far more and exhaust memory.
const MAX_PIXELS = 50_000_000;
const ACCEPTED = ['jpeg', 'png', 'webp'];

@Injectable()
export class SharpImageProcessor extends ImageProcessor {
  toAvatar(bytes: Uint8Array): Promise<Uint8Array | null> {
    return this.convert(bytes, (picture) =>
      // Applies the camera's orientation before the metadata that holds it is dropped.
      picture.autoOrient().resize(SIDE, SIDE, { fit: 'cover' }).webp({ quality: 82 }),
    );
  }

  toEvidence(bytes: Uint8Array): Promise<Uint8Array | null> {
    return this.convert(bytes, (picture) =>
      picture
        .autoOrient()
        .resize(EVIDENCE_SIDE, EVIDENCE_SIDE, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 80 }),
    );
  }

  private async convert(
    bytes: Uint8Array,
    shape: (picture: Sharp) => Sharp,
  ): Promise<Uint8Array | null> {
    try {
      const picture = sharp(bytes, { limitInputPixels: MAX_PIXELS });
      // The content decides, not the name or header the client sent.
      const { format } = await picture.metadata();
      if (!ACCEPTED.includes(format)) return null;
      return await shape(picture).toBuffer();
    } catch {
      return null;
    }
  }
}

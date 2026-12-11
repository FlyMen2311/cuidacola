import { Injectable } from '@nestjs/common';
import sharp from 'sharp';
import { ImageProcessor } from '../application/image-processor.port.js';

const SIDE = 512;
// Enough for a 48-megapixel phone camera; a small file can claim far more and exhaust memory.
const MAX_PIXELS = 50_000_000;
const ACCEPTED = ['jpeg', 'png', 'webp'];

@Injectable()
export class SharpImageProcessor extends ImageProcessor {
  async toAvatar(bytes: Uint8Array): Promise<Uint8Array | null> {
    try {
      const picture = sharp(bytes, { limitInputPixels: MAX_PIXELS });
      // The content decides, not the name or header the client sent.
      const { format } = await picture.metadata();
      if (!ACCEPTED.includes(format)) return null;
      return await picture
        // Applies the camera's orientation before the metadata that holds it is dropped.
        .autoOrient()
        .resize(SIDE, SIDE, { fit: 'cover' })
        .webp({ quality: 82 })
        .toBuffer();
    } catch {
      return null;
    }
  }
}

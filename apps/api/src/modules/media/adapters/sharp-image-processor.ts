import { Injectable } from '@nestjs/common';
import sharp, { type Sharp } from 'sharp';
import { type GalleryPicture, ImageProcessor } from '../application/image-processor.port.js';

const SIDE = 512;
const EVIDENCE_SIDE = 1600;
const LARGE_SIDE = 1600;
const SMALL_SIDE = 640;
// Enough for a 48-megapixel phone camera; a small file can claim far more and exhaust memory.
const MAX_PIXELS = 50_000_000;
const ACCEPTED = ['jpeg', 'png', 'webp'];

/** Standing as it was taken, uncropped and never bigger than it was. */
const whole = (picture: Sharp, side: number) =>
  picture
    .autoOrient()
    .resize(side, side, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 80 });

@Injectable()
export class SharpImageProcessor extends ImageProcessor {
  toAvatar(bytes: Uint8Array): Promise<Uint8Array | null> {
    return this.convert(bytes, (picture) =>
      // Applies the camera's orientation before the metadata that holds it is dropped.
      picture.autoOrient().resize(SIDE, SIDE, { fit: 'cover' }).webp({ quality: 82 }).toBuffer(),
    );
  }

  toEvidence(bytes: Uint8Array): Promise<Uint8Array | null> {
    return this.convert(bytes, (picture) => whole(picture, EVIDENCE_SIDE).toBuffer());
  }

  toGallery(bytes: Uint8Array): Promise<GalleryPicture | null> {
    return this.convert(bytes, async (picture) => {
      const [large, small] = await Promise.all([
        whole(picture.clone(), LARGE_SIDE).toBuffer({ resolveWithObject: true }),
        whole(picture.clone(), SMALL_SIDE).toBuffer(),
      ]);
      const { width, height } = large.info;
      return { large: large.data, small, width, height };
    });
  }

  private async convert<Made>(
    bytes: Uint8Array,
    make: (picture: Sharp) => Promise<Made>,
  ): Promise<Made | null> {
    try {
      const picture = sharp(bytes, { limitInputPixels: MAX_PIXELS });
      // The content decides, not the name or header the client sent.
      const { format } = await picture.metadata();
      if (!ACCEPTED.includes(format)) return null;
      return await make(picture);
    } catch {
      return null;
    }
  }
}

import { Injectable } from '@nestjs/common';
import sharp, { type Sharp } from 'sharp';
import { type GalleryPicture, ImageProcessor } from '../application/image-processor.port.js';
import { atMost } from './at-most.js';

const SIDE = 512;
const EVIDENCE_SIDE = 1600;
const LARGE_SIDE = 1600;
const SMALL_SIDE = 640;
// Enough for a 48-megapixel phone camera; a small file can claim far more and exhaust memory.
const MAX_PIXELS = 50_000_000;
// What was opened is never needed again, and keeping it took 1.5 GB after a few large pictures.
sharp.cache(false);
/**
 * A picture of that size can take 200 MB while it is opened, so only two at once, whoever sends them.
 * It also leaves room for the rest that shares those threads, like checking passwords.
 */
const AT_ONCE = 2;
const ACCEPTED = ['jpeg', 'png', 'webp'];

const WEBP = { quality: 80 };

/** Uncropped and never bigger than it was. */
const within = (picture: Sharp, side: number) =>
  picture.resize(side, side, { fit: 'inside', withoutEnlargement: true });

@Injectable()
export class SharpImageProcessor extends ImageProcessor {
  private readonly turn = atMost(AT_ONCE);

  toAvatar(bytes: Uint8Array): Promise<Uint8Array | null> {
    return this.convert(bytes, (picture) =>
      // Applies the camera's orientation before the metadata that holds it is dropped.
      picture.autoOrient().resize(SIDE, SIDE, { fit: 'cover' }).webp({ quality: 82 }).toBuffer(),
    );
  }

  toEvidence(bytes: Uint8Array): Promise<Uint8Array | null> {
    return this.convert(bytes, (picture) =>
      within(picture.autoOrient(), EVIDENCE_SIDE).webp(WEBP).toBuffer(),
    );
  }

  toGallery(bytes: Uint8Array): Promise<GalleryPicture | null> {
    return this.convert(bytes, async (picture) => {
      // Opened once, which is what takes memory: the small one comes from the large one.
      const { data, info } = await within(picture.autoOrient(), LARGE_SIDE)
        .raw()
        .toBuffer({ resolveWithObject: true });
      const { width, height, channels } = info;
      const large = sharp(data, { raw: { width, height, channels } });
      const small = await within(large.clone(), SMALL_SIDE).webp(WEBP).toBuffer();
      return { large: await large.webp(WEBP).toBuffer(), small, width, height };
    });
  }

  private convert<Made>(
    bytes: Uint8Array,
    make: (picture: Sharp) => Promise<Made>,
  ): Promise<Made | null> {
    return this.turn(() => this.open(bytes, make));
  }

  private async open<Made>(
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

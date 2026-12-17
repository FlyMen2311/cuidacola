import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { SharpImageProcessor } from './sharp-image-processor.js';

const images = new SharpImageProcessor();

/** A picture with something in it, so that a crop or a turn can be told. */
const picture = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: '#2f6f4f' } }).composite([
    {
      input: {
        create: { width: width / 4, height: height / 4, channels: 3, background: '#f4c542' },
      },
      gravity: 'northwest',
    },
  ]);

describe('a photo of the gallery', () => {
  it('is kept whole in two sizes, and says how big the large one is', async () => {
    const made = await images.toGallery(await picture(4000, 3000).jpeg().toBuffer());
    expect(made).toMatchObject({ width: 1600, height: 1200 });
    const sizes = [made?.large, made?.small].map((bytes) => sharp(bytes).metadata());
    expect(await Promise.all(sizes)).toMatchObject([
      { format: 'webp', width: 1600, height: 1200 },
      { format: 'webp', width: 640, height: 480 },
    ]);
  });

  it('is not made bigger than it was', async () => {
    const made = await images.toGallery(await picture(400, 800).png().toBuffer());
    expect(made).toMatchObject({ width: 400, height: 800 });
    expect(await sharp(made?.small).metadata()).toMatchObject({ width: 320, height: 640 });
  });

  it('stands up, and says nothing of where it was taken', async () => {
    const taken = await picture(800, 400)
      .withExif({
        IFD0: { Make: 'Telefono' },
        IFD3: { GPSLatitude: '39/1 28/1 0/1', GPSLongitude: '0/1 22/1 0/1' },
      })
      // As a phone held upright leaves it.
      .withMetadata({ orientation: 6 })
      .jpeg()
      .toBuffer();
    expect((await sharp(taken).metadata()).exif).toBeDefined();
    const made = await images.toGallery(taken);
    expect(made).toMatchObject({ width: 400, height: 800 });
    for (const bytes of [made?.large, made?.small]) {
      const { exif, xmp, iptc, orientation } = await sharp(bytes).metadata();
      expect([exif, xmp, iptc, orientation]).toEqual([undefined, undefined, undefined, undefined]);
    }
  });

  it('comes out the same from the same file, which is how a removed one is known', async () => {
    const bytes = await picture(1000, 700).jpeg().toBuffer();
    const [one, other] = [await images.toGallery(bytes), await images.toGallery(bytes)];
    expect(one).not.toBeNull();
    expect(one).toEqual(other);
  });

  it('has to be a picture', async () => {
    expect(await images.toGallery(new TextEncoder().encode('<svg></svg>'))).toBeNull();
    expect(await images.toGallery(await picture(40, 40).gif().toBuffer())).toBeNull();
  });
});

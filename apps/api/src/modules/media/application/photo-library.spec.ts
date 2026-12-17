import { describe, expect, it, vi } from 'vitest';
import { galleryFiles } from '../domain/photo.js';
import { PhotoLibrary } from './photo-library.js';

const bytes = (text: string) => new TextEncoder().encode(text);

function library(refuse: (key: string) => boolean = () => false) {
  const files = new Map<string, Uint8Array>();
  const storage = {
    put: async (key: string, body: Uint8Array) => {
      if (refuse(key)) throw new Error('full');
      files.set(key, body);
    },
    get: async (key: string) => files.get(key) ?? null,
    delete: async (key: string) => void files.delete(key),
  };
  // Says what each file was made into, instead of drawing it.
  const made = (kind: string) => (from: Uint8Array) =>
    Buffer.concat([bytes(`${kind}:`), Buffer.from(from)]);
  const images = {
    toAvatar: async (from: Uint8Array) => made('avatar')(from),
    toEvidence: async (from: Uint8Array) => made('evidence')(from),
    toGallery: async (from: Uint8Array) =>
      from.length === 0
        ? null
        : { large: made('large')(from), small: made('small')(from), width: 1600, height: 1200 },
  };
  return { files, photos: new PhotoLibrary(storage, images, vi.fn()) };
}

describe('the photos of a gallery', () => {
  it('are two files that are seen by anyone and go away together', async () => {
    const { files, photos } = library();
    const added = await photos.addToGallery(bytes('patio'));
    expect(added).toMatchObject({ width: 1600, height: 1200 });
    const keys = galleryFiles(added?.key as string);
    expect([...files.keys()]).toEqual(keys);
    expect(await Promise.all(keys.map(async (key) => `${await photos.read(key)}`))).toEqual([
      'large:patio',
      'small:patio',
    ]);
    await photos.discard(...keys);
    expect(files.size).toBe(0);
  });

  it('leave nothing behind when one of the two cannot be stored', async () => {
    for (const ending of [/-s\.webp$/, /[0-9a-f]\.webp$/]) {
      const { files, photos } = library((key) => ending.test(key));
      await expect(photos.addToGallery(bytes('patio'))).rejects.toThrow('full');
      expect(files.size).toBe(0);
    }
  });

  it('have to be pictures', async () => {
    const { files, photos } = library();
    expect(await photos.addToGallery(new Uint8Array())).toBeNull();
    expect(files.size).toBe(0);
  });
});

describe('a photo that was removed', () => {
  it('is known whichever way it comes back', async () => {
    const { photos } = library();
    const face = (await photos.add(bytes('cara'))) as string;
    const home = (await photos.addToGallery(bytes('patio')))?.key as string;
    const prints = [await photos.fingerprint(face), await photos.fingerprint(home)];
    // The files they were made from, whether for the profile or for the gallery.
    expect(await photos.isSame(bytes('cara'), ...prints)).toBe(true);
    expect(await photos.isSame(bytes('patio'), ...prints)).toBe(true);
    // The one that was published.
    expect(await photos.isSame((await photos.read(home)) as Uint8Array, ...prints)).toBe(true);
    expect(await photos.isSame(bytes('otra'), ...prints)).toBe(false);
    expect(await photos.isSame(bytes('cara'))).toBe(false);
  });
});

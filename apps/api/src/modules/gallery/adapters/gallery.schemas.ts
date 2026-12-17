import { z } from 'zod';
import { photoPath } from '../../media/adapters/photo-path.js';
import { smallKey } from '../../media/domain/photo.js';
import type { GalleryPhoto } from '../domain/gallery.js';

export const galleryPhotoResponse = z.object({
  id: z.string(),
  /** The whole picture, to open it. */
  photo: z.string(),
  /** The same, smaller, for the page. */
  small: z.string(),
  /** Of the large one, to leave its place before it loads. */
  width: z.number(),
  height: z.number(),
  caption: z.string().nullable(),
});

export const galleryResponse = z.object({
  photos: z.array(galleryPhotoResponse),
  /** How many fit. */
  max: z.number(),
});

/** All of them, in order. The rules say how long a caption is; this only stops a huge body. */
export const arrangeBody = z
  .array(z.strictObject({ id: z.string().max(100), caption: z.string().max(2000).nullable() }))
  .max(100);

export const shownPhoto = ({
  id,
  photoKey,
  width,
  height,
  caption,
}: GalleryPhoto): z.infer<typeof galleryPhotoResponse> => ({
  id,
  photo: photoPath(photoKey),
  small: photoPath(smallKey(photoKey)),
  width,
  height,
  caption,
});

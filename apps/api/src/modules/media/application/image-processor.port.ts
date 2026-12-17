export interface GalleryPicture {
  /** The whole frame, in a box of 1600 pixels. */
  large: Uint8Array;
  /** The same, in one of 640, for the page. */
  small: Uint8Array;
  /** Of the large one. */
  width: number;
  height: number;
}

export abstract class ImageProcessor {
  /**
   * A new square WebP made from the picture, carrying none of its metadata (a phone writes
   * where it was taken). Null when the bytes are not a JPEG, PNG or WebP picture.
   */
  abstract toAvatar(bytes: Uint8Array): Promise<Uint8Array | null>;
  /**
   * A WebP of the picture that keeps its whole frame (nothing is cropped) and fits in a box of
   * 1600 pixels, without metadata. Null when the bytes are not a JPEG, PNG or WebP picture.
   */
  abstract toEvidence(bytes: Uint8Array): Promise<Uint8Array | null>;
  /**
   * Two WebP of the picture that keep its whole frame, without metadata. The same bytes always give
   * the same files. Null when they are not a JPEG, PNG or WebP picture.
   */
  abstract toGallery(bytes: Uint8Array): Promise<GalleryPicture | null>;
}

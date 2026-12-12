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
}

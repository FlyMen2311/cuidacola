export abstract class ImageProcessor {
  /**
   * A new square WebP made from the picture, carrying none of its metadata (a phone writes
   * where it was taken). Null when the bytes are not a JPEG, PNG or WebP picture.
   */
  abstract toAvatar(bytes: Uint8Array): Promise<Uint8Array | null>;
}

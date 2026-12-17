export interface Light {
  uri: string;
  mimeType: string;
  /** Once it is sent. */
  release: () => void;
}

/** On a phone the picker lowers the quality, not the size: one of 48 megapixels may still be refused. */
export async function lighten(uri: string, mimeType: string): Promise<Light> {
  return { uri, mimeType, release: () => {} };
}

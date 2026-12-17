export interface Light {
  uri: string;
  mimeType: string;
  /** Once it is sent. */
  release: () => void;
}

/** On a phone the picker has made it smaller already. */
export async function lighten(uri: string, mimeType: string): Promise<Light> {
  return { uri, mimeType, release: () => {} };
}

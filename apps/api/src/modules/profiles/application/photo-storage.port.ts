export abstract class PhotoStorage {
  abstract put(key: string, bytes: Uint8Array): Promise<void>;
  /** Null when there is nothing under that key. */
  abstract get(key: string): Promise<Uint8Array | null>;
  abstract delete(key: string): Promise<void>;
}

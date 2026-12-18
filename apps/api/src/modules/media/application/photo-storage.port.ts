/** A file of the store, and when it was last written. */
export interface StoredFile {
  key: string;
  modifiedAt: Date;
}

export abstract class PhotoStorage {
  abstract put(key: string, bytes: Uint8Array): Promise<void>;
  /** Null when there is nothing under that key. */
  abstract get(key: string): Promise<Uint8Array | null>;
  abstract delete(key: string): Promise<void>;
  /** Every file whose key starts with the prefix, a page at a time so a big store fits in memory. */
  abstract list(prefix: string): AsyncIterable<StoredFile>;
}

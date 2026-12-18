import {
  PhotoStorage,
  type StoredFile,
} from '../../src/modules/media/application/photo-storage.port.js';

/**
 * The store of photos, in memory, for tests. Says a file was written when the clock says, so a test can
 * leave files that look old.
 */
export class MemoryPhotoStorage extends PhotoStorage {
  readonly files = new Map<string, Uint8Array>();
  private readonly written = new Map<string, Date>();

  constructor(
    private readonly options: { now?: () => Date; refuse?: (key: string) => boolean } = {},
  ) {
    super();
  }

  async put(key: string, bytes: Uint8Array): Promise<void> {
    if (this.options.refuse?.(key)) throw new Error('full');
    this.files.set(key, bytes);
    this.written.set(key, this.options.now?.() ?? new Date());
  }

  async get(key: string): Promise<Uint8Array | null> {
    return this.files.get(key) ?? null;
  }

  async delete(key: string): Promise<void> {
    this.files.delete(key);
    this.written.delete(key);
  }

  async *list(prefix: string): AsyncIterable<StoredFile> {
    for (const key of [...this.files.keys()].sort()) {
      if (key.startsWith(prefix)) yield { key, modifiedAt: this.written.get(key) as Date };
    }
  }
}

/** The files of the store that some row points at, and so are in use. */
export abstract class RecordedPhotos {
  abstract keys(): Promise<Set<string>>;
}

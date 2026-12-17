/** The translation key of why a picture did not go up. */
export type UploadFailure =
  | 'photoTooBig'
  | 'photoUnreadable'
  | 'photoRemoved'
  | 'galleryFull'
  | 'sitterOff'
  | 'tooFast'
  | 'offline'
  | 'unknown';

export interface Picked {
  key: string;
  uri: string;
  mimeType: string;
  /** The name of the file, when the device gives one. */
  name?: string;
}

export interface Upload extends Picked {
  state: 'waiting' | 'sending' | 'failed';
  failure?: UploadFailure;
}

/** Those that failed for something that may have changed by now. */
const worthAnotherTry: (UploadFailure | undefined)[] = [
  'offline',
  'unknown',
  'tooFast',
  'galleryFull',
];

export const canRetry = ({ state, failure }: Upload) =>
  state === 'failed' && worthAnotherTry.includes(failure);

/** The first ones that fit are sent; the rest stay in the list, to say which did not. */
export const queued = (picked: Picked[], room: number): Upload[] =>
  picked.map((one, index) =>
    index < room
      ? { ...one, state: 'waiting' }
      : { ...one, state: 'failed', failure: 'galleryFull' },
  );

export function retried(uploads: Upload[], room: number): Upload[] {
  let left = room;
  return uploads.map((one) => {
    if (!canRetry(one) || left <= 0) return one;
    left -= 1;
    return { ...one, state: 'waiting', failure: undefined };
  });
}

/**
 * Sends the waiting ones one after another (spec 019, D3). One that fails does not stop the rest;
 * one that goes well leaves the list, because it is in the gallery from then on.
 */
export async function sendAll(
  uploads: Upload[],
  send: (upload: Upload) => Promise<UploadFailure | null>,
  change: (update: (now: Upload[]) => Upload[]) => void,
): Promise<void> {
  for (const upload of uploads) {
    if (upload.state !== 'waiting') continue;
    const { key } = upload;
    change((now) => now.map((one) => (one.key === key ? { ...one, state: 'sending' } : one)));
    const failure = await send(upload);
    change((now) =>
      failure
        ? now.map((one) => (one.key === key ? { ...one, state: 'failed', failure } : one))
        : now.filter((one) => one.key !== key),
    );
  }
}

export function failureOf(status: number, detail?: string): UploadFailure {
  if (status === 413) return 'photoTooBig';
  if (status === 422) return detail === 'PHOTO_REMOVED' ? 'photoRemoved' : 'photoUnreadable';
  if (status === 415) return 'photoUnreadable';
  if (status === 409) return detail === 'SITTER_MODE_OFF' ? 'sitterOff' : 'galleryFull';
  return status === 429 ? 'tooFast' : 'unknown';
}

/** One place towards the start (-1) or the end (1); at the ends it stays where it is. */
export function moved<T extends { id: string }>(photos: T[], id: string, by: number): T[] {
  const from = photos.findIndex((one) => one.id === id);
  const to = from + by;
  const one = photos[from];
  if (!one || to < 0 || to >= photos.length) return photos;
  const rest = photos.filter((other) => other.id !== id);
  return [...rest.slice(0, to), one, ...rest.slice(to)];
}

export const withCaption = <T extends { id: string; caption: string | null }>(
  photos: T[],
  id: string,
  caption: string,
): T[] => photos.map((one) => (one.id === id ? { ...one, caption: caption.trim() || null } : one));

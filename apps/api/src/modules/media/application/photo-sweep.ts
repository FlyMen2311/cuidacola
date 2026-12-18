import { EVIDENCE_KEY, PHOTO_KEY, REPORTED_KEY } from '../domain/photo.js';
import type { PhotoStorage } from './photo-storage.port.js';
import type { RecordedPhotos } from './recorded-photos.port.js';

export type SweepMode = 'off' | 'dry-run' | 'on';

export interface SweepResult {
  /** Files with a name the API makes. */
  looked: number;
  /** Of those, older than the margin and in no row. */
  forgotten: number;
  deleted: number;
  failed: number;
  /** Too many to be true: nothing was deleted. */
  stopped: boolean;
}

/** A file may be stored a moment before the row that points at it: an upload is never that slow. */
const MARGIN_MS = 24 * 3_600_000;
/**
 * More than half of the store forgotten is likelier a wrong read than so much waste. A few files are let
 * through even so, or a small store with two forgotten files out of three would never be cleaned.
 */
const BRAKE_SHARE = 0.5;
const BRAKE_FREE = 20;

/** Only the names the API makes: never the marks of erased accounts, nor anything else in the bucket. */
const isOurs = (key: string) =>
  PHOTO_KEY.test(key) || EVIDENCE_KEY.test(key) || REPORTED_KEY.test(key);

const madrid = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Madrid',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  hourCycle: 'h23',
});

/** Once a day, at four in the morning in Madrid, when almost nobody uploads. `last` is the day it last ran. */
export function shouldSweepAt(now: Date, last: string | null): boolean {
  const parts = Object.fromEntries(
    madrid.formatToParts(now).map(({ type, value }) => [type, value]),
  );
  return parts.hour === '04' && `${parts.year}-${parts.month}-${parts.day}` !== last;
}

export const madridDay = (now: Date) =>
  now.toLocaleDateString('en-CA', { timeZone: 'Europe/Madrid' });

/** Deletes the files of the store that nobody uses any more (spec 021). */
export class PhotoSweep {
  constructor(
    private readonly storage: PhotoStorage,
    private readonly recorded: RecordedPhotos,
    private readonly log: { info: (message: string) => void; error: (message: string) => void },
  ) {}

  /** Null when it is switched off. Throws, having deleted nothing, when it cannot know what is in use. */
  async run(mode: SweepMode, now = new Date()): Promise<SweepResult | null> {
    if (mode === 'off') return null;
    let looked = 0;
    const old: string[] = [];
    for await (const { key, modifiedAt } of this.storage.list('')) {
      if (!isOurs(key)) continue;
      looked += 1;
      if (now.getTime() - modifiedAt.getTime() > MARGIN_MS) old.push(key);
    }
    // Read after the list, so a photo recorded meanwhile is kept.
    const inUse = await this.recorded.keys();
    const forgotten = old.filter((key) => !inUse.has(key));
    const result = { looked, forgotten: forgotten.length, deleted: 0, failed: 0, stopped: false };

    if (forgotten.length > BRAKE_FREE && forgotten.length > looked * BRAKE_SHARE) {
      this.log.error(
        `Photo sweep stopped: ${forgotten.length} of ${looked} files look forgotten, too many to be true. Nothing deleted.`,
      );
      return { ...result, stopped: true };
    }
    if (mode === 'dry-run') {
      this.log.info(`Photo sweep, dry run: looked at ${looked}, would delete ${forgotten.length}.`);
      return result;
    }
    for (const key of forgotten) {
      try {
        await this.storage.delete(key);
        result.deleted += 1;
      } catch {
        // Still forgotten tomorrow, so it is tried again then.
        result.failed += 1;
      }
    }
    const message = `Photo sweep: looked at ${looked}, deleted ${result.deleted}, failed ${result.failed}.`;
    if (result.failed > 0) this.log.error(message);
    else this.log.info(message);
    return result;
  }
}

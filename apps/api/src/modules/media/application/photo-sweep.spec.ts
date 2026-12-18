import { describe, expect, it, vi } from 'vitest';
import { MemoryPhotoStorage } from '../../../../test/support/memory-photo-storage.js';
import { PhotoSweep, shouldSweepAt } from './photo-sweep.js';

const HOUR = 3_600_000;
const name = (n: number) => `${String(n).padStart(8, '0')}-0000-4000-8000-000000000000`;
const photo = (n: number) => `${name(n)}.webp`;
const bytes = new Uint8Array([1]);

/** A store written two days ago, and a sweep that knows what is in use. */
async function sweep(files: string[], inUse: string[], written = new Date(Date.now() - 48 * HOUR)) {
  const storage = new MemoryPhotoStorage({ now: () => written });
  for (const key of files) await storage.put(key, bytes);
  const log = { info: vi.fn(), error: vi.fn() };
  const recorded = { keys: vi.fn(async () => new Set(inUse)) };
  return { storage, log, recorded, photos: new PhotoSweep(storage, recorded, log) };
}

describe('the sweep of the photos nobody uses', () => {
  it('deletes the files of the API that no row points at, and keeps the rest', async () => {
    const files = [
      photo(1),
      photo(2),
      `${name(3)}-s.webp`,
      `evidence/${name(4)}/${photo(5)}`,
      `evidence/${name(4)}/${photo(6)}`,
      `reported/${photo(7)}`,
      `reported/${photo(8)}`,
      `erasures/${name(9)}`,
      'something-else.txt',
    ];
    const inUse = [photo(1), `evidence/${name(4)}/${photo(5)}`, `reported/${photo(7)}`];
    const { storage, photos, log } = await sweep(files, inUse);

    expect(await photos.run('on')).toEqual({
      looked: 7,
      forgotten: 4,
      deleted: 4,
      failed: 0,
      stopped: false,
    });
    expect([...storage.files.keys()].sort()).toEqual(
      [...inUse, `erasures/${name(9)}`, 'something-else.txt'].sort(),
    );
    expect(log.info).toHaveBeenCalledWith(expect.stringContaining('deleted 4'));
  });

  it('leaves alone what was written in the last 24 hours, which may still be on its way', async () => {
    const { storage, photos } = await sweep([photo(1)], [], new Date(Date.now() - 23 * HOUR));
    expect(await photos.run('on')).toMatchObject({ looked: 1, forgotten: 0, deleted: 0 });
    expect(storage.files.has(photo(1))).toBe(true);
  });

  it('only counts in a dry run', async () => {
    const { storage, photos, log } = await sweep([photo(1), photo(2)], [photo(1)]);
    expect(await photos.run('dry-run')).toMatchObject({ looked: 2, forgotten: 1, deleted: 0 });
    expect(storage.files.size).toBe(2);
    expect(log.info).toHaveBeenCalledWith(expect.stringContaining('dry run'));
  });

  it('does nothing when switched off', async () => {
    const { storage, photos, recorded } = await sweep([photo(1)], []);
    expect(await photos.run('off')).toBeNull();
    expect(storage.files.size).toBe(1);
    expect(recorded.keys).not.toHaveBeenCalled();
  });

  it('stops and warns when it would delete more than half, which is likelier a wrong read than so much waste', async () => {
    const files = Array.from({ length: 50 }, (_, n) => photo(n));
    const { storage, photos, log } = await sweep(files, files.slice(0, 20));
    expect(await photos.run('on')).toMatchObject({
      looked: 50,
      forgotten: 30,
      deleted: 0,
      stopped: true,
    });
    expect(storage.files.size).toBe(50);
    expect(log.error).toHaveBeenCalled();
  });

  it('still cleans a small store, where a few files are already more than half', async () => {
    const { storage, photos } = await sweep([photo(1), photo(2), photo(3)], [photo(1)]);
    expect(await photos.run('on')).toMatchObject({ deleted: 2, stopped: false });
    expect(storage.files.size).toBe(1);
  });

  it('deletes nothing when it cannot know what is in use', async () => {
    const { storage, photos, recorded } = await sweep([photo(1)], []);
    recorded.keys.mockRejectedValueOnce(new Error('database down'));
    await expect(photos.run('on')).rejects.toThrow('database down');
    expect(storage.files.size).toBe(1);
  });

  it('counts the files it could not delete and goes on, to try them again next time', async () => {
    const { storage, photos } = await sweep([photo(1), photo(2)], []);
    const remove = storage.delete.bind(storage);
    storage.delete = async (key) =>
      key === photo(1) ? Promise.reject(new Error('busy')) : remove(key);
    expect(await photos.run('on')).toMatchObject({ forgotten: 2, deleted: 1, failed: 1 });
    expect([...storage.files.keys()]).toEqual([photo(1)]);
  });

  it('never names a file or a person in the log', async () => {
    const { photos, log } = await sweep([photo(1)], []);
    await photos.run('on');
    for (const [message] of [...log.info.mock.calls, ...log.error.mock.calls]) {
      expect(message).not.toContain(name(1));
    }
  });
});

describe('when the sweep runs', () => {
  it('is once a day, at four in the morning in Madrid', () => {
    expect(shouldSweepAt(new Date('2026-07-01T02:30:00Z'), null)).toBe(true); // 04:30 in summer
    expect(shouldSweepAt(new Date('2026-12-01T03:10:00Z'), null)).toBe(true); // 04:10 in winter
    expect(shouldSweepAt(new Date('2026-12-01T05:10:00Z'), null)).toBe(false);
    expect(shouldSweepAt(new Date('2026-12-01T03:40:00Z'), '2026-12-01')).toBe(false);
    expect(shouldSweepAt(new Date('2026-12-02T03:40:00Z'), '2026-12-01')).toBe(true);
  });
});

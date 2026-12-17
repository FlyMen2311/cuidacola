import { describe, expect, it } from 'vitest';
import { failureOf, moved, queued, retried, sendAll, type Upload, withCaption } from './uploads';

const picked = (count: number) =>
  Array.from({ length: count }, (_, n) => ({
    key: `k${n}`,
    uri: `blob:${n}`,
    mimeType: 'image/jpeg',
  }));

describe('choosing several at once', () => {
  it('lets the first ones in and says which did not fit', () => {
    const uploads = queued(picked(4), 2);
    expect(uploads.map((one) => one.state)).toEqual(['waiting', 'waiting', 'failed', 'failed']);
    expect(uploads[2]?.failure).toBe('galleryFull');
  });
});

describe('sending them', () => {
  it('goes one by one, and one that fails does not stop the others', async () => {
    const seen: string[] = [];
    let now: Upload[] = queued(picked(3), 8);
    let sending = 0;
    await sendAll(
      now,
      async ({ key }) => {
        sending += 1;
        expect(sending).toBe(1);
        seen.push(key);
        await Promise.resolve();
        sending -= 1;
        return key === 'k1' ? 'photoTooBig' : null;
      },
      (change) => {
        now = change(now);
      },
    );
    expect(seen).toEqual(['k0', 'k1', 'k2']);
    // The ones that went up leave the list: they are already in the gallery.
    expect(now).toMatchObject([{ key: 'k1', state: 'failed', failure: 'photoTooBig' }]);
  });

  it('does not send the ones that did not fit', async () => {
    const seen: string[] = [];
    await sendAll(
      queued(picked(3), 1),
      async ({ key }) => {
        seen.push(key);
        return null;
      },
      () => {},
    );
    expect(seen).toEqual(['k0']);
  });
});

describe('trying again', () => {
  const failed = (key: string, failure: Upload['failure']): Upload => ({
    key,
    uri: '',
    mimeType: 'image/png',
    state: 'failed',
    failure,
  });

  it('takes the ones that may go well now, up to the room there is', () => {
    const now = [
      failed('cut', 'offline'),
      failed('big', 'photoTooBig'),
      failed('full', 'galleryFull'),
      failed('late', 'tooFast'),
    ];
    expect(retried(now, 2).map((one) => one.state)).toEqual([
      'waiting',
      'failed',
      'waiting',
      'failed',
    ]);
  });

  it('never takes one the team removed', () => {
    expect(retried([failed('gone', 'photoRemoved')], 8)[0]?.state).toBe('failed');
  });
});

describe('why one was refused', () => {
  it.each([
    [413, undefined, 'photoTooBig'],
    [415, undefined, 'photoUnreadable'],
    [422, 'NOT_AN_IMAGE', 'photoUnreadable'],
    [422, 'PHOTO_REMOVED', 'photoRemoved'],
    [409, 'GALLERY_FULL', 'galleryFull'],
    [409, 'SITTER_MODE_OFF', 'sitterOff'],
    [429, undefined, 'tooFast'],
    [500, undefined, 'unknown'],
  ])('%s %s is %s', (status, detail, failure) => {
    expect(failureOf(status, detail)).toBe(failure);
  });
});

describe('the order', () => {
  const photos = ['a', 'b', 'c'].map((id) => ({ id, caption: null as string | null }));
  const ids = (list: { id: string }[]) => list.map((one) => one.id).join('');

  it('moves one place', () => {
    expect(ids(moved(photos, 'b', -1))).toBe('bac');
    expect(ids(moved(photos, 'b', 1))).toBe('acb');
  });

  it('puts one the first', () => {
    expect(ids(moved(photos, 'c', -2))).toBe('cab');
  });

  it('leaves it alone at the ends', () => {
    expect(ids(moved(photos, 'a', -1))).toBe('abc');
    expect(ids(moved(photos, 'c', 1))).toBe('abc');
  });

  it('writes a description, and none when it is blank', () => {
    expect(withCaption(photos, 'b', '  El patio ')[1]?.caption).toBe('El patio');
    expect(withCaption(photos, 'b', '   ')[1]?.caption).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import { arrange, hasRoom, MAX_CAPTION, MAX_GALLERY_PHOTOS } from './gallery.js';

describe('hasRoom', () => {
  it('takes eight photos and no more', () => {
    expect(MAX_GALLERY_PHOTOS).toBe(8);
    expect(hasRoom(0)).toBe(true);
    expect(hasRoom(7)).toBe(true);
    expect(hasRoom(8)).toBe(false);
  });
});

describe('arrange', () => {
  const there = ['a', 'b', 'c'];
  const plain = (...ids: string[]) => ids.map((id) => ({ id, caption: null }));

  it('leaves them in the order asked for', () => {
    expect(arrange(there, plain('c', 'a', 'b'))).toEqual(plain('c', 'a', 'b'));
    expect(arrange([], [])).toEqual([]);
  });

  it('refuses a list that is not the photos there are now', () => {
    for (const ids of [['a', 'b'], ['a', 'b', 'c', 'd'], ['a', 'b', 'd'], ['a', 'b', 'b'], []]) {
      expect(arrange(there, plain(...ids))).toBe('GALLERY_CHANGED');
    }
  });

  it('keeps what is said about a photo in one line, and nothing when it is blank', () => {
    const said = (caption: string | null) => arrange(['a'], [{ id: 'a', caption }]);
    expect(said('  El patio,\n donde   duermen ')).toEqual([
      { id: 'a', caption: 'El patio, donde duermen' },
    ]);
    expect(said(' \n ')).toEqual([{ id: 'a', caption: null }]);
    expect(said(` ${'x'.repeat(MAX_CAPTION)} `)).toEqual([
      { id: 'a', caption: 'x'.repeat(MAX_CAPTION) },
    ]);
    expect(said('x'.repeat(MAX_CAPTION + 1))).toBe('CAPTION_TOO_LONG');
  });
});

import { describe, expect, it } from 'vitest';
import { loads, pageAt, step } from './viewer-page';

describe('the viewer', () => {
  it('loads only the open photo and the ones beside it', () => {
    expect([0, 1, 2, 3, 4].filter((one) => loads(one, 2))).toEqual([1, 2, 3]);
    expect([0, 1, 2, 3, 4].filter((one) => loads(one, 0))).toEqual([0, 1]);
  });

  it('knows which one a finger has reached', () => {
    expect(pageAt(0, 360, 3)).toBe(0);
    expect(pageAt(190, 360, 3)).toBe(1);
    expect(pageAt(720, 360, 3)).toBe(2);
  });

  it('never leaves the list, not even when the scroll bounces or has no width yet', () => {
    expect(pageAt(-40, 360, 3)).toBe(0);
    expect(pageAt(900, 360, 3)).toBe(2);
    expect(pageAt(10, 0, 3)).toBe(0);
    expect(step(0, -1, 3)).toBe(0);
    expect(step(2, 1, 3)).toBe(2);
    expect(step(1, 1, 3)).toBe(2);
  });
});

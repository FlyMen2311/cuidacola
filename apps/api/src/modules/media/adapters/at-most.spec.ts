import { describe, expect, it } from 'vitest';
import { atMost } from './at-most.js';

describe('atMost', () => {
  it('lets only so many run at once, in the order they came, and gives each its answer', async () => {
    const run = atMost(2);
    let now = 0;
    let most = 0;
    const started: number[] = [];
    const work = (n: number) =>
      run(async () => {
        started.push(n);
        most = Math.max(most, ++now);
        await new Promise((done) => setTimeout(done, 5));
        now -= 1;
        return n * 10;
      });
    expect(await Promise.all([1, 2, 3, 4, 5].map(work))).toEqual([10, 20, 30, 40, 50]);
    expect(most).toBe(2);
    expect(started).toEqual([1, 2, 3, 4, 5]);
  });

  it('goes on after one fails', async () => {
    const run = atMost(1);
    const failed = run(() => Promise.reject(new Error('broken')));
    const next = run(async () => 'fine');
    await expect(failed).rejects.toThrow('broken');
    expect(await next).toBe('fine');
  });
});

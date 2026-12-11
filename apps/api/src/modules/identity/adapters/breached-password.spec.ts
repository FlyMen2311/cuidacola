import { afterEach, describe, expect, it, vi } from 'vitest';
import { isBreached } from './breached-password.js';

// SHA-1 of "password" is 5BAA6 followed by this.
const SUFFIX = '1E4C9B93F3F0682250B6CF8331B7EE68FD8';

const answer =
  (body: string, status = 200) =>
  async () =>
    new Response(body, { status });

/** A service that never answers, until the caller gives up. */
const silence = (_: unknown, init?: RequestInit) =>
  new Promise<Response>((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
  });

describe('isBreached', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('sends only the start of the hash and finds the rest in the answer', async () => {
    const fetch = vi.fn(answer(`0000:3\r\n${SUFFIX}:52\r\n`));
    vi.stubGlobal('fetch', fetch);

    expect(await isBreached('password')).toBe(true);
    expect(fetch).toHaveBeenCalledWith(
      'https://api.pwnedpasswords.com/range/5BAA6',
      expect.anything(),
    );
  });

  it.each(['0000:3', `${SUFFIX}:0`])('passes when the answer is %s', async (body) => {
    vi.stubGlobal('fetch', answer(body));
    expect(await isBreached('password')).toBe(false);
  });

  it('tries once more after a failure', async () => {
    const fetch = vi.fn(answer(`${SUFFIX}:1`)).mockImplementationOnce(answer('', 503));
    vi.stubGlobal('fetch', fetch);
    expect(await isBreached('password')).toBe(true);
  });

  it('gives up on a service that never answers', async () => {
    vi.stubGlobal('fetch', silence);
    await expect(isBreached('password', 20)).rejects.toThrow(/timeout/i);
  });
});

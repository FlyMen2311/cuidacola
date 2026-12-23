import { describe, expect, it } from 'vitest';
import {
  adoptSessionLink,
  type LinkStore,
  PENDING_KEY,
  PENDING_MS,
  rememberPendingLink,
  renewPendingLink,
  takeSessionLink,
} from './session-link';

function memory(): LinkStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    get: async (key) => data.get(key) ?? null,
    set: async (key, value) => void data.set(key, value),
    remove: async (key) => void data.delete(key),
  };
}

const NOW = 1_000_000;
const COOKIE = 'better-auth.session_token=abc.def; Max-Age=604800; Path=/';
const link = (code: string | null, cookie: string | null = COOKIE) => {
  const query = new URLSearchParams({ intent: 'sitter' });
  if (code) query.set('code', code);
  if (cookie !== null) query.set('cookie', cookie);
  return `cuidacola:///account?${query}`;
};

describe('the session that comes back in the link of the email', () => {
  it('is taken out of the address, leaving the rest of it', () => {
    const taken = takeSessionLink(link('c-1'));
    expect(taken).toEqual({
      link: 'cuidacola:///account?intent=sitter',
      cookie: COOKIE,
      code: 'c-1',
    });
    expect(takeSessionLink('cuidacola:///account').cookie).toBeNull();
    // Without a session nothing is touched, whatever else is in the query.
    expect(takeSessionLink('cuidacola:///account?code=x').link).toBe('cuidacola:///account?code=x');
    expect(takeSessionLink(link('c-1', '')).link).toBe('cuidacola:///account?intent=sitter');
  });

  // The booking they were asking for, written inside the address, is not mistaken for a part of it (spec 036).
  it('keeps where they were going, whole', () => {
    const next = `next=${encodeURIComponent('/book?sitter=abc&service=walks')}`;
    const cookie = encodeURIComponent(COOKIE);
    expect(takeSessionLink(`cuidacola:///account?${next}&code=c-1&cookie=${cookie}`)).toEqual({
      link: `cuidacola:///account?${next}`,
      cookie: COOKIE,
      code: 'c-1',
    });
  });

  async function setup() {
    const store = memory();
    const kept: string[] = [];
    await rememberPendingLink(store, 'c-1', NOW);
    const adopt = (address: string, at = NOW + 1000) =>
      adoptSessionLink(address, {
        store,
        now: () => at,
        keepCookie: async (cookie) => void kept.push(cookie),
      });
    return { store, kept, adopt };
  }

  it('is kept when the link carries the code this phone made, and the address loses the secrets', async () => {
    const { kept, adopt } = await setup();
    expect(await adopt(link('c-1'))).toBe('cuidacola:///account?intent=sitter');
    expect(kept).toEqual([COOKIE]);
  });

  it('can be used once', async () => {
    const { store, kept, adopt } = await setup();
    await adopt(link('c-1'));
    await adopt(link('c-1'));
    expect(kept).toHaveLength(1);
    expect(store.data.has(PENDING_KEY)).toBe(false);
  });

  it('is ignored from a link that did not start here: another page cannot sign the person into its own account', async () => {
    const { store, kept, adopt } = await setup();
    for (const wrong of [null, 'otro', '']) {
      const result = await adopt(link(wrong));
      expect(result).toBe('cuidacola:///account?intent=sitter');
    }
    expect(kept).toEqual([]);
    // A forged link does not use up the real one.
    expect(store.data.has(PENDING_KEY)).toBe(true);
    await adopt(link('c-1'));
    expect(kept).toHaveLength(1);
  });

  // Spec 037: the email is sent again with the same link.
  it('lasts another hour when the email is sent again', async () => {
    const { store, kept, adopt } = await setup();
    await renewPendingLink(store, 'cuidacola:///account?next=x&code=c-1', NOW + PENDING_MS - 1);
    await adopt(link('c-1'), NOW + PENDING_MS + 1000);
    expect(kept).toEqual([COOKIE]);
  });

  it('is ignored when the code is too old, or when this phone made none', async () => {
    const { kept, adopt } = await setup();
    await adopt(link('c-1'), NOW + PENDING_MS + 1);
    expect(kept).toEqual([]);

    const bare = memory();
    const result = await adoptSessionLink(link('c-1'), {
      store: bare,
      now: () => NOW,
      keepCookie: async (cookie) => void kept.push(cookie),
    });
    expect(result).toBe('cuidacola:///account?intent=sitter');
    expect(kept).toEqual([]);
  });
});

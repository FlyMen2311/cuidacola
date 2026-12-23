/**
 * A phone opens the link of the verification email in the browser, which cannot hand its cookie to the
 * app. So the server sends the person back into the app with the session in the address
 * (`cuidacola:///account?cookie=…`), and the app keeps it (spec 002, T019).
 *
 * Any other app or web page can open `cuidacola://` addresses too. If those were believed, a page could
 * sign the victim into the attacker's account. So a session is only taken from a link that carries the
 * one-time code the app itself made when the person signed up, and that is still valid.
 */

export type LinkStore = {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
};

export const PENDING_KEY = 'cuidacola_pending_link';
/** The verification link lasts an hour; the code does not outlive it. */
export const PENDING_MS = 60 * 60 * 1000;

/**
 * The address without the session and the code, which must not reach the router or any log. Read by
 * hand: the phone's `URLSearchParams` is not complete, and this must behave the same everywhere.
 */
export function takeSessionLink(link: string): {
  link: string;
  cookie: string | null;
  code: string | null;
} {
  const at = link.indexOf('?');
  if (at < 0) return { link, cookie: null, code: null };
  const pairs = link
    .slice(at + 1)
    .split('&')
    .filter(Boolean)
    .map((pair) => {
      const eq = pair.indexOf('=');
      const decode = (text: string) => decodeURIComponent(text.replace(/\+/g, ' '));
      return eq < 0
        ? { key: decode(pair), value: '', raw: pair }
        : { key: decode(pair.slice(0, eq)), value: decode(pair.slice(eq + 1)), raw: pair };
    });
  const cookie = pairs.find((pair) => pair.key === 'cookie');
  if (!cookie) return { link, cookie: null, code: null };
  const code = pairs.find((pair) => pair.key === 'code');
  const rest = pairs
    .filter((pair) => pair.key !== 'cookie' && pair.key !== 'code')
    .map((pair) => pair.raw)
    .join('&');
  return {
    link: link.slice(0, at) + (rest ? `?${rest}` : ''),
    cookie: cookie.value,
    code: code?.value ?? null,
  };
}

/** Called when the person signs up: only a link that returns this code may bring a session. */
export function rememberPendingLink(store: LinkStore, code: string, now: number): Promise<void> {
  return store.set(PENDING_KEY, `${code}.${now + PENDING_MS}`);
}

/** The same link is sent again: its code lasts another hour, so the first email keeps working too. */
export async function renewPendingLink(store: LinkStore, link: string, now: number) {
  const code = link.match(/[?&]code=([^&]+)/)?.[1];
  if (code) await rememberPendingLink(store, code, now);
}

/**
 * Keeps the session of an incoming link when it belongs to a sign-up made on this phone, and returns
 * the address to go to, always without the secrets. A link from nowhere is just an address.
 */
export async function adoptSessionLink(
  link: string,
  deps: { store: LinkStore; now: () => number; keepCookie: (cookie: string) => Promise<void> },
): Promise<string> {
  const taken = takeSessionLink(link);
  if (taken.cookie === null) return taken.link;
  const pending = await deps.store.get(PENDING_KEY);
  const [code, expires] = pending?.split('.') ?? [];
  if (!code || !taken.code || code !== taken.code || Number(expires) < deps.now()) {
    return taken.link;
  }
  // One use only, and before keeping anything: a repeat of the same link finds nothing.
  await deps.store.remove(PENDING_KEY);
  await deps.keepCookie(taken.cookie);
  return taken.link;
}

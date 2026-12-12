/**
 * What `TRUST_PROXY` says about the proxies in front of the API, in the form Fastify wants. Without
 * it the address of a request is the one of whoever connected, so behind a proxy everyone would look
 * like the proxy; with it set wrongly anyone could pick their own address with a header. So it is
 * off unless said otherwise, and says how far to trust: a number of proxies, or their addresses.
 */
export type TrustProxy = boolean | number | string[];

const ADDRESS = /^[0-9a-f:.]+(\/\d{1,3})?$/i;

export function parseTrustProxy(value: string | undefined): TrustProxy {
  const text = value?.trim().toLowerCase() ?? '';
  if (text === '' || text === 'false' || text === '0') return false;
  // Trusting every hop lets a client write the address the API sees: only for a closed network.
  if (text === 'true') return true;
  if (/^\d+$/.test(text)) return Number(text);
  const addresses = text.split(',').map((one) => one.trim());
  if (addresses.every((one) => ADDRESS.test(one))) return addresses;
  throw new Error(
    'TRUST_PROXY must be false, true, a number of proxies, or a list of addresses or ranges',
  );
}

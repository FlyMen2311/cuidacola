import { describe, expect, it } from 'vitest';
import { parseTrustProxy } from './trust-proxy.js';

describe('TRUST_PROXY', () => {
  it.each([undefined, '', ' ', 'false', '0'])('trusts nobody when it is %j', (value) => {
    expect(parseTrustProxy(value)).toBe(false);
  });

  it('can trust every hop, a number of them, or a list of addresses and ranges', () => {
    expect(parseTrustProxy('true')).toBe(true);
    expect(parseTrustProxy('1')).toBe(1);
    expect(parseTrustProxy('2')).toBe(2);
    expect(parseTrustProxy('10.0.0.0/8, 192.168.1.5,::1')).toEqual([
      '10.0.0.0/8',
      '192.168.1.5',
      '::1',
    ]);
  });

  it('refuses what it cannot make sense of instead of trusting by accident', () => {
    expect(() => parseTrustProxy('yes please')).toThrow(/TRUST_PROXY/);
    expect(() => parseTrustProxy('10.0.0.1;rm')).toThrow(/TRUST_PROXY/);
  });
});

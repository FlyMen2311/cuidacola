import { createHmac, hkdfSync } from 'node:crypto';
import type { Noise } from '../domain/sitter-area.js';

/** Noise decided by a secret the server already has (derived from it, never the secret itself). */
export function areaNoise(secret: string): Noise {
  const key = Buffer.from(hkdfSync('sha256', secret, '', 'cuidacola/sitter-area/v1', 32));
  return (label) => {
    const digest = createHmac('sha256', key).update(label).digest();
    return [digest.readUInt32BE(0) / 2 ** 32, digest.readUInt32BE(4) / 2 ** 32];
  };
}

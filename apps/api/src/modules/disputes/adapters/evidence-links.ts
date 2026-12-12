import { createHmac, timingSafeEqual } from 'node:crypto';
import { EVIDENCE_LINK_MINUTES } from '../domain/evidence.js';

/**
 * The addresses of evidence pictures. They work for a few minutes and only for one picture, so they
 * can sit in an `<img>` (which sends no cookies on a phone) without making the picture public.
 */
export class EvidenceLinks {
  private readonly key: Buffer;

  constructor(
    secret: string,
    private readonly minutes = EVIDENCE_LINK_MINUTES,
  ) {
    // Derived, so that this secret never signs anything but these links.
    this.key = createHmac('sha256', secret).update('evidence-link').digest();
  }

  /** Where the picture can be fetched from now, relative to the API's address. */
  path(bookingId: string, photoId: string, now = new Date()): string {
    const expires = now.getTime() + this.minutes * 60_000;
    const signature = this.sign(bookingId, photoId, expires);
    return `/v1/evidence/${bookingId}/${photoId}?expires=${expires}&signature=${signature}`;
  }

  valid(
    bookingId: string,
    photoId: string,
    expires: string | undefined,
    signature: string | undefined,
    now = new Date(),
  ): boolean {
    const at = Number(expires);
    if (!signature || !Number.isInteger(at) || at < now.getTime()) return false;
    const expected = Buffer.from(this.sign(bookingId, photoId, at));
    const given = Buffer.from(signature);
    return given.length === expected.length && timingSafeEqual(given, expected);
  }

  private sign(bookingId: string, photoId: string, expires: number): string {
    return createHmac('sha256', this.key)
      .update(`${bookingId}.${photoId}.${expires}`)
      .digest('hex');
  }
}

import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * The link in the email of a suspension, which is the only way in for someone who cannot sign in. It
 * names one suspension and stops working after a week; it says nothing else and cannot be forged.
 */
export class AppealLinks {
  private readonly key: Buffer;

  constructor(secret: string) {
    // Derived, so that this secret never signs anything but these links.
    this.key = createHmac('sha256', secret).update('appeal-link').digest();
  }

  token(suspensionId: string, expires: Date): string {
    const at = expires.getTime();
    return `${suspensionId}.${at.toString(36)}.${this.sign(suspensionId, at)}`;
  }

  /** The suspension the token is for, or nothing if it is forged or past its time. */
  read(token: string, now = new Date()): string | null {
    const [id, expires, signature, ...extra] = token.split('.');
    const at = Number.parseInt(expires ?? '', 36);
    if (!id || !signature || extra.length > 0 || !Number.isInteger(at) || at < now.getTime()) {
      return null;
    }
    const expected = Buffer.from(this.sign(id, at));
    const given = Buffer.from(signature);
    return given.length === expected.length && timingSafeEqual(given, expected) ? id : null;
  }

  private sign(id: string, expires: number): string {
    // 128 bits are plenty for a link that lives a week, and keep it short enough for a route.
    return createHmac('sha256', this.key)
      .update(`${id}.${expires}`)
      .digest()
      .subarray(0, 16)
      .toString('base64url');
  }
}

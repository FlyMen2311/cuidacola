import type { Dispute } from '../domain/dispute.js';

export abstract class DisputeRepository {
  abstract find(bookingId: string): Promise<Dispute | null>;
  /**
   * Opens it only if the money of the booking is still held, in the same statement, so that the
   * moment it is handed over and the moment it is disputed cannot both win. Refuses a second one.
   */
  abstract open(dispute: Dispute): Promise<'OPENED' | 'ALREADY_OPEN' | 'NOT_HELD'>;
  /** Writes the other side's version once, while the time lasts: false when it no longer may be. */
  abstract respond(bookingId: string, text: string, now: Date): Promise<boolean>;
}

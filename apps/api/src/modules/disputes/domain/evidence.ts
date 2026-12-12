import type { Role } from '../../bookings/domain/booking.js';
import type { Dispute } from './dispute.js';

/** Each side may attach this many pictures to a dispute (FR-007). */
export const MAX_EVIDENCE_PER_SIDE = 5;

/** How long the address of a picture works once it has been handed out. */
export const EVIDENCE_LINK_MINUTES = 10;

/** A picture that proves something, kept apart from the public ones. */
export interface EvidencePhoto {
  id: string;
  bookingId: string;
  /** Who added it. */
  side: Role;
  /** Where the store keeps it; never shown to anybody. */
  key: string;
  addedAt: Date;
}

/**
 * Who may add or remove pictures: the side that opened it, until it is decided; the other side too,
 * but only while it can still give its version. Once it has been decided the evidence is fixed.
 */
export function mayChangeEvidence(dispute: Dispute, role: Role, now: Date): boolean {
  if (dispute.status !== 'open') return false;
  return role === dispute.openedBy || now.getTime() <= dispute.respondBy.getTime();
}

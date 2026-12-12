import type { BookingRepository } from '../../bookings/application/booking-repository.port.js';
import type { Role } from '../../bookings/domain/booking.js';
import type { PhotoLibrary } from '../../media/application/photo-library.js';
import { MAX_EVIDENCE_PER_SIDE, mayChangeEvidence } from '../domain/evidence.js';
import type { DisputeRepository } from './dispute-repository.port.js';

export type EvidenceRefusal = 'NOT_FOUND' | 'NOT_ALLOWED' | 'NOT_AN_IMAGE' | 'TOO_MANY';

/** The pictures each side attaches to a dispute (spec 010, FR-007). */
export class DisputeEvidence {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly repository: DisputeRepository,
    private readonly library: PhotoLibrary,
  ) {}

  async add(
    userId: string,
    bookingId: string,
    bytes: Uint8Array,
  ): Promise<{ id: string } | EvidenceRefusal> {
    const booking = await this.bookings.find(userId, bookingId);
    const dispute = await this.repository.find(bookingId);
    if (!booking || !dispute) return 'NOT_FOUND';
    const side: Role = booking.ownerId === userId ? 'owner' : 'sitter';
    if (!mayChangeEvidence(dispute, side, new Date())) return 'NOT_ALLOWED';
    const key = await this.library.addEvidence(bookingId, bytes);
    if (!key) return 'NOT_AN_IMAGE';
    const id = crypto.randomUUID();
    const added = await this.repository.addPhoto(
      { id, bookingId, side, key, addedAt: new Date() },
      MAX_EVIDENCE_PER_SIDE,
    );
    if (added === 'ADDED') return { id };
    // Nothing points at the file now, so it must not stay behind.
    await this.library.discard(key);
    return added === 'FULL' ? 'TOO_MANY' : 'NOT_ALLOWED';
  }

  async remove(
    userId: string,
    bookingId: string,
    photoId: string,
  ): Promise<EvidenceRefusal | null> {
    const booking = await this.bookings.find(userId, bookingId);
    if (!booking) return 'NOT_FOUND';
    const side: Role = booking.ownerId === userId ? 'owner' : 'sitter';
    const removed = await this.repository.removePhoto(bookingId, photoId, side);
    if (!removed) return 'NOT_FOUND';
    await this.library.discard(removed.key);
    return null;
  }

  /** The bytes of a picture, or null when there is none. Who may ask is decided before this. */
  async read(bookingId: string, photoId: string): Promise<Uint8Array | null> {
    const photo = await this.repository.photo(bookingId, photoId);
    return photo ? this.library.readEvidence(photo.key) : null;
  }
}

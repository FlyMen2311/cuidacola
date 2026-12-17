import type { GalleryPhoto } from '../../gallery/domain/gallery.js';
import type { SitterOffer } from '../domain/sitter-offer.js';
import type { Found, SitterSearch } from '../domain/sitter-search.js';

export interface Sitter {
  id: string;
  firstName: string;
  lastName: string;
  city: string;
  photoKey: string | null;
  /** They can work: correct their offer and accept the requests they have. */
  enabled: boolean;
  /** Anyone can find them and ask them for a booking. Never without `enabled`. */
  visible: boolean;
  offer: SitterOffer | null;
}

export abstract class SitterRepository {
  /** Null when the person has no profile. */
  abstract find(userId: string): Promise<Sitter | null>;
  /** Where the person says they live, to search around them. Null when they have no profile. */
  abstract postalCodeOf(userId: string): Promise<string | null>;
  /** What clients say of them, as far as it may be seen already. */
  abstract rating(userId: string): Promise<{ average: number; count: number } | null>;
  /**
   * Over the last year: the accepted bookings of this sitter (including those they then cancelled)
   * and how many of those they cancelled. A booking the owner cancelled after accepting is not counted:
   * it cannot be told from one cancelled while pending, and it is not the sitter's doing either way.
   */
  abstract cancellations(userId: string): Promise<{ cancelled: number; accepted: number }>;
  /** The photos of their home and their care, in order. */
  abstract gallery(userId: string): Promise<GalleryPhoto[]>;
  abstract save(userId: string, offer: SitterOffer): Promise<void>;
  /** Who has a public page, most recently changed first. */
  abstract listPublic(limit: number): Promise<{ id: string; updatedAt: Date }[]>;
  /** Listable sitters, nearest first. Null when the postal code does not exist. */
  abstract search(search: SitterSearch, limit: number, offset: number): Promise<Found[] | null>;
}

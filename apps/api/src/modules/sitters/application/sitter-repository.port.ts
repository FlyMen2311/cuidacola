import type { SitterOffer } from '../domain/sitter-offer.js';
import type { Found, SitterSearch } from '../domain/sitter-search.js';

export interface Sitter {
  id: string;
  firstName: string;
  lastName: string;
  city: string;
  photoKey: string | null;
  enabled: boolean;
  offer: SitterOffer | null;
}

export abstract class SitterRepository {
  /** Null when the person has no profile. */
  abstract find(userId: string): Promise<Sitter | null>;
  /** What clients say of them, as far as it may be seen already. */
  abstract rating(userId: string): Promise<{ average: number; count: number } | null>;
  abstract save(userId: string, offer: SitterOffer): Promise<void>;
  /** Listable sitters, nearest first. Null when the postal code does not exist. */
  abstract search(search: SitterSearch, limit: number, offset: number): Promise<Found[] | null>;
}

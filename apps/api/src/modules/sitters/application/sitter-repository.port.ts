import type { SitterOffer } from '../domain/sitter-offer.js';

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
  abstract save(userId: string, offer: SitterOffer): Promise<void>;
}

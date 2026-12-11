import { type OfferProblem, offerProblem, type SitterOffer, tidy } from '../domain/sitter-offer.js';
import type { SitterRepository } from './sitter-repository.port.js';

export type SaveRefusal = OfferProblem | 'SITTER_MODE_OFF';

export interface PublicSitter extends SitterOffer {
  id: string;
  firstName: string;
  lastInitial: string;
  city: string;
  photoKey: string | null;
}

export class Sitters {
  constructor(private readonly repository: SitterRepository) {}

  async myOffer(userId: string): Promise<SitterOffer | null> {
    return (await this.repository.find(userId))?.offer ?? null;
  }

  async save(userId: string, offer: SitterOffer): Promise<SitterOffer | SaveRefusal> {
    // The mode already demands a profile and a confirmed email.
    if (!(await this.repository.find(userId))?.enabled) return 'SITTER_MODE_OFF';
    const tidied = tidy(offer);
    const problem = offerProblem(tidied);
    if (problem) return problem;
    await this.repository.save(userId, tidied);
    return tidied;
  }

  /** What anyone may see, built field by field. Nothing while the mode is off. */
  async publicSitter(userId: string): Promise<PublicSitter | null> {
    const sitter = await this.repository.find(userId);
    if (!sitter?.enabled || !sitter.offer) return null;
    const { description, prices, pets, dogSizes, maxPets, weekdays } = sitter.offer;
    return {
      id: sitter.id,
      firstName: sitter.firstName,
      lastInitial: ([...sitter.lastName][0] ?? '').toLocaleUpperCase('es'),
      city: sitter.city,
      photoKey: sitter.photoKey,
      description,
      prices,
      pets,
      dogSizes,
      maxPets,
      weekdays,
    };
  }
}

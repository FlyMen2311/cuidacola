import type { GalleryPhoto } from '../../gallery/domain/gallery.js';
import { initial } from '../../profiles/domain/profile.js';
import { type Area, type Noise, sitterArea } from '../domain/sitter-area.js';
import { type OfferProblem, offerProblem, type SitterOffer, tidy } from '../domain/sitter-offer.js';
import { PAGE_SIZE, type SitterSearch } from '../domain/sitter-search.js';
import type { SitterRepository } from './sitter-repository.port.js';

export type SaveRefusal = OfferProblem | 'SITTER_MODE_OFF';

export interface PublicSitter extends SitterOffer {
  id: string;
  firstName: string;
  lastInitial: string;
  city: string;
  photoKey: string | null;
  rating: { average: number; count: number } | null;
  /** The last year: of the bookings this sitter accepted, how many they cancelled. */
  cancellations: { cancelled: number; accepted: number };
  gallery: GalleryPhoto[];
}

export type SearchRefusal = 'UNKNOWN_POSTAL_CODE' | 'PRICE_NEEDS_SERVICE';

export class Sitters {
  constructor(
    private readonly repository: SitterRepository,
    /** Decides where the map draws each sitter; see `sitterArea`. */
    private readonly noise: Noise,
  ) {}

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

  /** What anyone may see, built field by field. Nothing while the mode is off or the team hid it. */
  async publicSitter(userId: string): Promise<PublicSitter | null> {
    const sitter = await this.repository.find(userId);
    if (!sitter?.visible || !sitter.offer) return null;
    const { description, prices, pets, dogSizes, maxPets, weekdays } = sitter.offer;
    return {
      id: sitter.id,
      firstName: sitter.firstName,
      lastInitial: initial(sitter.lastName),
      city: sitter.city,
      photoKey: sitter.photoKey,
      rating: await this.repository.rating(userId),
      cancellations: await this.repository.cancellations(userId),
      gallery: await this.repository.gallery(userId),
      description,
      prices,
      pets,
      dogSizes,
      maxPets,
      weekdays,
    };
  }

  /** For the sitemap: who has a public page and when it last changed. Ids only, nothing else. */
  listPublic(limit: number) {
    return this.repository.listPublic(limit);
  }

  /** Same rule as the public page: only what is named here gets out. */
  async search(search: SitterSearch) {
    if (search.maxPriceCents !== undefined && !search.service) {
      return 'PRICE_NEEDS_SERVICE' satisfies SearchRefusal;
    }
    // One more than a page tells whether there is a next one.
    const found = await this.repository.search(
      search,
      PAGE_SIZE + 1,
      (search.page - 1) * PAGE_SIZE,
    );
    if (!found) return 'UNKNOWN_POSTAL_CODE' satisfies SearchRefusal;
    return {
      hasMore: found.length > PAGE_SIZE,
      sitters: found.slice(0, PAGE_SIZE).map((one) => ({
        id: one.id,
        firstName: one.firstName,
        lastInitial: initial(one.lastName),
        city: one.city,
        photoKey: one.photoKey,
        home: one.home,
        distanceKm: Math.round(one.meters / 1000),
        area: sitterArea(this.noise, one) satisfies Area,
        prices: one.prices,
        pets: one.pets,
        rating: one.rating,
      })),
    };
  }
}

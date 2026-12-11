import type { sitterOffer } from '../../../database/schema.js';
import type { DogSize, Pet, SitterOffer } from '../domain/sitter-offer.js';

type Row = typeof sitterOffer.$inferSelect;

export const toOffer = (row: Row): SitterOffer => ({
  description: row.description,
  prices: { boarding: row.boardingCents, visits: row.visitCents, walks: row.walkCents },
  pets: row.pets as Pet[],
  dogSizes: row.dogSizes as DogSize[],
  maxPets: row.maxPets,
  weekdays: row.weekdays,
});

export const toRow = ({ prices, ...offer }: SitterOffer) => ({
  ...offer,
  boardingCents: prices.boarding,
  visitCents: prices.visits,
  walkCents: prices.walks,
});

import type { Pet, PetData } from '../domain/pet.js';

/** Every method is scoped to the owner: someone else's pet does not exist. */
export abstract class PetRepository {
  abstract list(ownerId: string): Promise<Pet[]>;
  /** Null when the owner already has as many as `limit`. */
  abstract add(ownerId: string, pet: PetData, limit: number): Promise<Pet | null>;
  abstract update(ownerId: string, id: string, pet: PetData): Promise<Pet | null>;
  /** Says which photo it had. Null when there is no such pet. */
  abstract remove(ownerId: string, id: string): Promise<{ photoKey: string | null } | null>;
  /** Swaps the photo and says which one it replaced. Null when there is no such pet. */
  abstract setPhoto(
    ownerId: string,
    id: string,
    key: string | null,
  ): Promise<{ previous: string | null } | null>;
}

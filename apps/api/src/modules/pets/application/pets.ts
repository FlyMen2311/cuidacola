import type { PhotoLibrary } from '../../media/application/photo-library.js';
import {
  MAX_PETS_PER_OWNER,
  type Pet,
  type PetData,
  type PetProblem,
  petProblem,
  tidy,
} from '../domain/pet.js';
import type { PetRepository } from './pet-repository.port.js';

export type PetRefusal = PetProblem | 'TOO_MANY_PETS' | 'NOT_FOUND' | 'NOT_AN_IMAGE';

export class Pets {
  constructor(
    private readonly repository: PetRepository,
    private readonly library: PhotoLibrary,
  ) {}

  list(ownerId: string): Promise<Pet[]> {
    return this.repository.list(ownerId);
  }

  async add(ownerId: string, data: PetData): Promise<Pet | PetRefusal> {
    const pet = tidy(data);
    const problem = petProblem(pet, new Date().getFullYear());
    if (problem) return problem;
    return (await this.repository.add(ownerId, pet, MAX_PETS_PER_OWNER)) ?? 'TOO_MANY_PETS';
  }

  async update(ownerId: string, id: string, data: PetData): Promise<Pet | PetRefusal> {
    const pet = tidy(data);
    const problem = petProblem(pet, new Date().getFullYear());
    if (problem) return problem;
    return (await this.repository.update(ownerId, id, pet)) ?? 'NOT_FOUND';
  }

  async remove(ownerId: string, id: string): Promise<boolean> {
    const removed = await this.repository.remove(ownerId, id);
    await this.library.discard(removed?.photoKey ?? null);
    return removed !== null;
  }

  async setPhoto(
    ownerId: string,
    id: string,
    bytes: Uint8Array,
  ): Promise<{ key: string } | PetRefusal> {
    const key = await this.library.add(bytes);
    if (!key) return 'NOT_AN_IMAGE';
    const changed = await this.repository.setPhoto(ownerId, id, key);
    await this.library.discard(changed ? changed.previous : key);
    return changed ? { key } : 'NOT_FOUND';
  }

  async removePhoto(ownerId: string, id: string): Promise<boolean> {
    const changed = await this.repository.setPhoto(ownerId, id, null);
    await this.library.discard(changed?.previous ?? null);
    return changed !== null;
  }
}

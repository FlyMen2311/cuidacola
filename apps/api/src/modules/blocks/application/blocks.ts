import type { BlockedPerson, BlockRepository } from './block-repository.port.js';

export type BlockRefusal = 'NOT_FOUND';

/**
 * Not wanting to deal with someone (spec 011). The other person is never told: they only find that
 * they cannot ask for a booking, which looks the same as a sitter who is not available.
 */
export class Blocks {
  constructor(private readonly repository: BlockRepository) {}

  async block(userId: string, who: string): Promise<BlockRefusal | null> {
    // Nobody blocks themselves; it would only ever be a mistake.
    if (userId === who) return 'NOT_FOUND';
    return (await this.repository.add(userId, who)) === 'ADDED' ? null : 'NOT_FOUND';
  }

  unblock(userId: string, id: string): Promise<void> {
    return this.repository.remove(userId, id);
  }

  list(userId: string): Promise<BlockedPerson[]> {
    return this.repository.list(userId);
  }

  between(a: string, b: string): Promise<boolean> {
    return this.repository.between(a, b);
  }
}

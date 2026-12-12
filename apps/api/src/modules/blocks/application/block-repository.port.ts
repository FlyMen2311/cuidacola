export interface BlockedPerson {
  /** Of the block itself, not of the account. */
  id: string;
  name: string;
  blockedAt: Date;
}

export abstract class BlockRepository {
  /** Blocking twice is the same as blocking once. */
  abstract add(blockerId: string, blockedId: string): Promise<'ADDED' | 'NOT_FOUND'>;
  /** Only the blocker's own. */
  abstract remove(blockerId: string, id: string): Promise<void>;
  abstract list(blockerId: string): Promise<BlockedPerson[]>;
  /** Whether either of the two has blocked the other. */
  abstract between(a: string, b: string): Promise<boolean>;
}

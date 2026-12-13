/**
 * Who has been erased, kept apart from the database. A copy of the database is older than the people who
 * asked to be erased after it was made: restoring it would bring them back. The ledger lives in the object
 * store, which is not rolled back with the database, so after a restore the erasures can be made again
 * (spec 012, story 2.2). It holds an opaque identifier and a date, nothing about the person.
 */
export abstract class ErasureLedger {
  abstract record(userId: string, at: Date): Promise<void>;
  /** Takes an entry back, for an erasure that did not happen after all. */
  abstract forget(userId: string): Promise<void>;
  abstract all(): Promise<string[]>;
}

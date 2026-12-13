import { ErasureLedger } from '../application/erasure-ledger.port.js';

/** For machines that have no object store to keep it in (`ERASURE_LEDGER=false`); production refuses it. */
export class NoErasureLedger extends ErasureLedger {
  async record(): Promise<void> {}
  async forget(): Promise<void> {}
  async all(): Promise<string[]> {
    return [];
  }
}

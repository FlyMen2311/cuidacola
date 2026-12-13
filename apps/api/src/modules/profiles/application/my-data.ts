import { accountDeletedMail } from '../../identity/application/account-mails.js';
import type { Mailer } from '../../identity/application/mailer.port.js';
import type { PhotoLibrary } from '../../media/application/photo-library.js';
import type { PayoutAccountCloser } from '../../payouts/application/payout-account-closer.port.js';
import { isRecentSignIn } from '../domain/account.js';
import type { AccountStore, PersonalData } from './account-store.port.js';
import type { ErasureLedger } from './erasure-ledger.port.js';

export class MyData {
  constructor(
    private readonly store: AccountStore,
    private readonly mailer: Mailer,
    private readonly photos: Pick<PhotoLibrary, 'discard'>,
    private readonly ledger: ErasureLedger,
    private readonly payouts: Pick<PayoutAccountCloser, 'close'>,
    private readonly reportError: (message: string) => void,
  ) {}

  export(userId: string): Promise<PersonalData | null> {
    return this.store.read(userId);
  }

  /**
   * `MONEY_HELD` while any of their bookings still has money held: it has to be handed over or returned
   * first. `OPEN_BOOKING` while a request waits for an answer or a booking is still to happen.
   * What the law makes us keep (the money of a booking and a dispute about it) stays, without their
   * name, contact, animals or words; the rest goes (spec 002, T023).
   * `TRY_LATER` when the erasure cannot be written down where a restored backup will find it: erasing
   * anyway would let the person come back with the next restore (spec 012), so it waits.
   */
  async delete(person: {
    id: string;
    email: string;
    signedInAt: Date;
  }): Promise<'DELETED' | 'SIGN_IN_AGAIN' | 'MONEY_HELD' | 'OPEN_BOOKING' | 'TRY_LATER'> {
    if (!isRecentSignIn(person.signedInAt, new Date())) return 'SIGN_IN_AGAIN';
    if (await this.store.holdsMoney(person.id)) return 'MONEY_HELD';
    if (await this.store.hasOpenBooking(person.id)) return 'OPEN_BOOKING';
    // Written down first: if it cannot be, nothing is erased; if the erasure then fails, it is taken back.
    try {
      await this.ledger.record(person.id, new Date());
    } catch (error) {
      this.reportError(`Erasure not recorded: ${(error as Error).message}`);
      return 'TRY_LATER';
    }
    // A sitter's account at the payment provider goes with theirs. If the provider refuses, nothing has
    // been erased and they can try again.
    try {
      await this.payouts.close(person.id);
    } catch (error) {
      await this.ledger
        .forget(person.id)
        .catch((problem: Error) =>
          this.reportError(`Erasure entry not taken back: ${problem.message}`),
        );
      this.reportError(`Payout account not closed: ${(error as Error).message}`);
      return 'TRY_LATER';
    }
    let photoKeys: (string | null)[];
    try {
      ({ photoKeys } = await this.store.erase(person.id));
    } catch (error) {
      await this.ledger
        .forget(person.id)
        .catch((problem: Error) =>
          this.reportError(`Erasure entry not taken back: ${problem.message}`),
        );
      throw error;
    }
    await this.photos.discard(...photoKeys);
    // The account is gone either way; a mail server being down must not say otherwise.
    this.mailer
      .send(accountDeletedMail(person.email))
      .catch((error: Error) => this.reportError(`Mail not sent: ${error.message}`));
    return 'DELETED';
  }
}

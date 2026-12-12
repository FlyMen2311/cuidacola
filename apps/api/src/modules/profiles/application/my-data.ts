import { accountDeletedMail } from '../../identity/application/account-mails.js';
import type { Mailer } from '../../identity/application/mailer.port.js';
import type { PhotoLibrary } from '../../media/application/photo-library.js';
import { isRecentSignIn } from '../domain/account.js';
import type { AccountStore, PersonalData } from './account-store.port.js';

export class MyData {
  constructor(
    private readonly store: AccountStore,
    private readonly mailer: Mailer,
    private readonly photos: Pick<PhotoLibrary, 'discard'>,
    private readonly reportError: (message: string) => void,
  ) {}

  export(userId: string): Promise<PersonalData | null> {
    return this.store.read(userId);
  }

  /** `MONEY_HELD` while any of their bookings still has money held: it has to be handed over or returned first. */
  async delete(person: {
    id: string;
    email: string;
    signedInAt: Date;
  }): Promise<'DELETED' | 'SIGN_IN_AGAIN' | 'MONEY_HELD'> {
    if (!isRecentSignIn(person.signedInAt, new Date())) return 'SIGN_IN_AGAIN';
    if (await this.store.holdsMoney(person.id)) return 'MONEY_HELD';
    const { photoKeys } = await this.store.erase(person.id);
    await this.photos.discard(...photoKeys);
    // The account is gone either way; a mail server being down must not say otherwise.
    this.mailer
      .send(accountDeletedMail(person.email))
      .catch((error: Error) => this.reportError(`Mail not sent: ${error.message}`));
    return 'DELETED';
  }
}

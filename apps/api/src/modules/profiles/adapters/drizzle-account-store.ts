import { Inject, Injectable } from '@nestjs/common';
import { asc, eq, inArray, or } from 'drizzle-orm';
import { DATABASE, type Database } from '../../../database/database.module.js';
import {
  account,
  booking,
  chatMessage,
  pet,
  profile,
  session,
  sitterOffer,
  user,
  verification,
} from '../../../database/schema.js';
import { toBooking } from '../../bookings/adapters/booking-columns.js';
import { petColumns, toPet } from '../../pets/adapters/pet-columns.js';
import { toOffer } from '../../sitters/adapters/offer-row.js';
import { AccountStore, type PersonalData } from '../application/account-store.port.js';

@Injectable()
export class DrizzleAccountStore extends AccountStore {
  constructor(@Inject(DATABASE) private readonly db: Database) {
    super();
  }

  // Columns are listed one by one: a new secret column must not end up in the export.
  async read(userId: string): Promise<PersonalData | null> {
    const [owner] = await this.db
      .select({
        name: user.name,
        email: user.email,
        emailVerified: user.emailVerified,
        createdAt: user.createdAt,
        termsVersion: user.termsVersion,
        termsAcceptedAt: user.termsAcceptedAt,
        adultConfirmedAt: user.adultConfirmedAt,
      })
      .from(user)
      .where(eq(user.id, userId));
    if (!owner) return null;

    const [details] = await this.db
      .select({
        firstName: profile.firstName,
        lastName: profile.lastName,
        postalCode: profile.postalCode,
        city: profile.city,
        phone: profile.phone,
        sitterEnabled: profile.sitterEnabled,
        photoKey: profile.photoKey,
      })
      .from(profile)
      .where(eq(profile.userId, userId));
    const signInMethods = await this.db
      .select({ provider: account.providerId, createdAt: account.createdAt })
      .from(account)
      .where(eq(account.userId, userId));
    const sessions = await this.db
      .select({
        ipAddress: session.ipAddress,
        userAgent: session.userAgent,
        createdAt: session.createdAt,
        expiresAt: session.expiresAt,
      })
      .from(session)
      .where(eq(session.userId, userId));

    const [offered] = await this.db
      .select()
      .from(sitterOffer)
      .where(eq(sitterOffer.userId, userId));
    const pets = await this.db.select(petColumns).from(pet).where(eq(pet.userId, userId));
    const booked = await this.db
      .select()
      .from(booking)
      .where(or(eq(booking.ownerId, userId), eq(booking.sitterId, userId)));
    const chat = booked.length
      ? await this.db
          .select()
          .from(chatMessage)
          .where(
            inArray(
              chatMessage.bookingId,
              booked.map((one) => one.id),
            ),
          )
          .orderBy(asc(chatMessage.sentAt))
      : [];
    const { photoKey = null, ...shown } = details ?? {};
    return {
      account: owner,
      profile: details ? (shown as PersonalData['profile']) : null,
      photoKey,
      sitterOffer: offered ? toOffer(offered) : null,
      pets: pets.map(toPet),
      // The animals in someone else's request are their owner's data, not the sitter's.
      bookings: booked.map(toBooking).map((one) => ({
        ...one,
        pets: one.ownerId === userId ? one.pets : [],
        chat: chat.filter((message) => message.bookingId === one.id),
      })),
      signInMethods,
      sessions,
    };
  }

  async erase(userId: string): Promise<{ photoKeys: (string | null)[] }> {
    return this.db.transaction(async (tx) => {
      const [had] = await tx
        .select({ photoKey: profile.photoKey })
        .from(profile)
        .where(eq(profile.userId, userId))
        .for('update');
      const petPhotos = await tx
        .select({ photoKey: pet.photoKey })
        .from(pet)
        .where(eq(pet.userId, userId))
        .for('update');
      // Pending password-reset links point at the account without a foreign key.
      await tx.delete(verification).where(eq(verification.value, userId));
      // Sessions, sign-in methods and the profile go with it (cascade).
      await tx.delete(user).where(eq(user.id, userId));
      return { photoKeys: [had?.photoKey ?? null, ...petPhotos.map((row) => row.photoKey)] };
    });
  }
}

import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, exists, gte, inArray, isNotNull, isNull, or, sql } from 'drizzle-orm';
import { DATABASE, type Database } from '../../../database/database.module.js';
import { DELETED_ACCOUNT } from '../../../database/deleted-account.js';
import {
  commentHidden,
  madridToday,
  shownComment,
  visibleReview,
} from '../../../database/review-visibility.js';
import {
  account,
  booking,
  chatMessage,
  dispute,
  disputePhoto,
  galleryPhoto,
  payment,
  pet,
  profile,
  profileCopy,
  profileCopyPhoto,
  profileMeasure,
  removedPhoto,
  report,
  review,
  reviewReply,
  session,
  sitterOffer,
  textReport,
  user,
  verification,
} from '../../../database/schema.js';
import { toBooking } from '../../bookings/adapters/booking-columns.js';
import { galleryFiles } from '../../media/domain/photo.js';
import { petColumns, toPet } from '../../pets/adapters/pet-columns.js';
import { toOffer } from '../../sitters/adapters/offer-row.js';
import { AccountStore, type PersonalData } from '../application/account-store.port.js';

const NO_MEASURE = {
  hiddenName: null,
  hiddenDescription: null,
  hiddenReason: null,
  hiddenAt: null,
  photoReason: null,
  photoAt: null,
};

@Injectable()
export class DrizzleAccountStore extends AccountStore {
  constructor(@Inject(DATABASE) private readonly db: Database) {
    super();
  }

  // Columns are listed one by one: a new secret column must not end up in the export.
  async recordConsent(userId: string, termsVersion: string, at: Date): Promise<void> {
    await this.db
      .update(user)
      .set({ termsVersion, termsAcceptedAt: at, adultConfirmedAt: at })
      .where(eq(user.id, userId));
  }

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
    const reviews = await this.db
      .select({
        bookingId: review.bookingId,
        direction: review.direction,
        rating: review.rating,
        comment: sql<
          string | null
        >`case when ${review.authorId} = ${userId} then ${review.comment} else ${shownComment} end`,
        commentHidden,
        withdrawn: sql<boolean>`${review.withdrawnAt} is not null`,
        createdAt: review.createdAt,
        written: sql<boolean>`${review.authorId} = ${userId}`,
      })
      .from(review)
      .innerJoin(booking, eq(booking.id, review.bookingId))
      .where(or(eq(review.authorId, userId), and(eq(review.subjectId, userId), visibleReview)));
    const replies = await this.db
      .select({
        bookingId: review.bookingId,
        direction: review.direction,
        body: reviewReply.body,
        createdAt: reviewReply.createdAt,
        written: sql<boolean>`${reviewReply.authorId} = ${userId}`,
      })
      .from(reviewReply)
      .innerJoin(review, eq(review.id, reviewReply.reviewId))
      .where(
        or(
          eq(reviewReply.authorId, userId),
          and(
            eq(review.authorId, userId),
            isNull(reviewReply.hiddenAt),
            isNull(review.withdrawnAt),
          ),
        ),
      );
    const reports = await this.db
      .select({
        bookingId: report.bookingId,
        reason: report.reason,
        details: report.details,
        createdAt: report.createdAt,
      })
      .from(report)
      .where(eq(report.reporterId, userId));
    const replyReports = await this.db
      .select({
        replyId: reviewReply.id,
        reason: textReport.reason,
        details: textReport.details,
        createdAt: textReport.createdAt,
      })
      .from(textReport)
      .innerJoin(reviewReply, eq(reviewReply.id, textReport.replyId))
      .where(eq(textReport.reporterId, userId));
    const reviewReports = await this.db
      .select({
        reviewId: review.id,
        reason: textReport.reason,
        details: textReport.details,
        createdAt: textReport.createdAt,
      })
      .from(textReport)
      .innerJoin(review, eq(review.id, textReport.reviewId))
      .where(eq(textReport.reporterId, userId));
    const profileReports = await this.db
      .select({
        sitterId: sql<string>`${textReport.sitterId}`,
        reason: textReport.reason,
        details: textReport.details,
        createdAt: textReport.createdAt,
      })
      .from(textReport)
      .where(and(eq(textReport.reporterId, userId), isNotNull(textReport.sitterId)));
    // Not who took it.
    const [measure] = await this.db
      .select({
        hiddenName: profileMeasure.hiddenName,
        hiddenDescription: profileMeasure.hiddenDescription,
        hiddenReason: profileMeasure.hiddenReason,
        hiddenAt: profileMeasure.hiddenAt,
        photoReason: profileMeasure.photoReason,
        photoAt: profileMeasure.photoAt,
      })
      .from(profileMeasure)
      .where(
        and(
          eq(profileMeasure.userId, userId),
          or(isNotNull(profileMeasure.hiddenAt), isNotNull(profileMeasure.photoAt)),
        ),
      );
    const removed = await this.db
      .selectDistinct({ reason: removedPhoto.reason, removedAt: removedPhoto.removedAt })
      .from(removedPhoto)
      .where(eq(removedPhoto.userId, userId))
      .orderBy(asc(removedPhoto.removedAt));
    const gallery = await this.db
      .select({
        photoKey: galleryPhoto.photoKey,
        caption: galleryPhoto.caption,
        createdAt: galleryPhoto.createdAt,
      })
      .from(galleryPhoto)
      .where(eq(galleryPhoto.userId, userId))
      .orderBy(asc(galleryPhoto.position), asc(galleryPhoto.id));
    const { photoKey = null, ...shown } = details ?? {};
    return {
      account: owner,
      profile: details ? (shown as PersonalData['profile']) : null,
      photoKey,
      gallery,
      sitterOffer: offered ? toOffer(offered) : null,
      pets: pets.map(toPet),
      reviews,
      replies,
      reports,
      replyReports,
      reviewReports,
      profileReports,
      measure:
        measure || removed.length > 0 ? { ...(measure ?? NO_MEASURE), gallery: removed } : null,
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

  async holdsMoney(userId: string): Promise<boolean> {
    const [one] = await this.db
      .select({ id: payment.bookingId })
      .from(payment)
      .innerJoin(booking, eq(booking.id, payment.bookingId))
      .where(
        and(
          eq(payment.status, 'held'),
          or(eq(booking.ownerId, userId), eq(booking.sitterId, userId)),
        ),
      )
      .limit(1);
    return one !== undefined;
  }

  async exists(userId: string): Promise<boolean> {
    const [one] = await this.db.select({ id: user.id }).from(user).where(eq(user.id, userId));
    return one !== undefined;
  }

  async hasOpenBooking(userId: string): Promise<boolean> {
    const [one] = await this.db
      .select({ id: booking.id })
      .from(booking)
      .where(
        and(
          or(eq(booking.ownerId, userId), eq(booking.sitterId, userId)),
          or(
            and(eq(booking.status, 'requested'), gte(booking.fromDate, madridToday)),
            and(
              eq(booking.status, 'accepted'),
              gte(booking.toDate, madridToday),
              // Unpaid and out of time, it has lapsed: it no longer keeps anyone from leaving (spec 008b).
              or(
                sql`exists (select 1 from ${payment} where ${payment.bookingId} = ${booking.id} and ${payment.status} <> 'pending')`,
                and(
                  sql`${booking.acceptedAt} > now() - interval '24 hours'`,
                  gte(booking.fromDate, madridToday),
                ),
              ),
            ),
          ),
        ),
      )
      .limit(1);
    return one !== undefined;
  }

  async erase(userId: string): Promise<{ photoKeys: (string | null)[] }> {
    return this.db.transaction(async (tx) => {
      // Nothing new can hang from the account from here on, and whatever was being saved has been: the
      // files below are all there are.
      await tx.select({ id: user.id }).from(user).where(eq(user.id, userId)).for('update');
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
      const copies = await tx
        .select({ photoKey: profileCopy.photoKey })
        .from(profileCopy)
        .where(eq(profileCopy.sitterId, userId));
      const copiedGallery = await tx
        .select({ photoKey: profileCopyPhoto.photoKey })
        .from(profileCopyPhoto)
        .innerJoin(profileCopy, eq(profileCopy.id, profileCopyPhoto.copyId))
        .where(eq(profileCopy.sitterId, userId));
      const gallery = await tx
        .select({ photoKey: galleryPhoto.photoKey })
        .from(galleryPhoto)
        .where(eq(galleryPhoto.userId, userId));
      const kept = await keepWhatTheLawRequires(tx, userId);
      // Pending password-reset links point at the account without a foreign key.
      await tx.delete(verification).where(eq(verification.value, userId));
      // Sessions, sign-in methods and the profile go with it (cascade).
      await tx.delete(user).where(eq(user.id, userId));
      return {
        photoKeys: [
          ...new Set([
            had?.photoKey ?? null,
            ...[...petPhotos, ...copies, ...copiedGallery].map((row) => row.photoKey),
            ...gallery.flatMap((row) => galleryFiles(row.photoKey)),
            ...kept,
          ]),
        ],
      };
    });
  }
}

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0];

/**
 * A booking that moved money, or that was disputed, has to be kept (the money, the dates, the decision),
 * and the other person still has it in their history. It goes on, without the person: it is handed to a
 * nameless account of its own (so nothing joins it back to them), and what they wrote or showed is
 * removed: their chat messages and reviews go with the account, and here their animals, their message
 * on the request, their side of the dispute and the pictures they added. Everything else is deleted
 * with the account. Returns the evidence files to remove from the store.
 */
async function keepWhatTheLawRequires(tx: Tx, userId: string): Promise<string[]> {
  const mine = or(eq(booking.ownerId, userId), eq(booking.sitterId, userId));
  const kept = await tx
    .select({ id: booking.id, ownerId: booking.ownerId })
    .from(booking)
    .where(
      and(
        mine,
        or(
          exists(tx.select().from(payment).where(eq(payment.bookingId, booking.id))),
          exists(tx.select().from(dispute).where(eq(dispute.bookingId, booking.id))),
        ),
      ),
    )
    .for('update');
  if (kept.length === 0) return [];

  const ids = kept.map((one) => one.id);
  const asOwner = kept.filter((one) => one.ownerId === userId).map((one) => one.id);
  const side = (id: string) => (asOwner.includes(id) ? 'owner' : 'sitter');

  const pictures = await tx
    .select({
      id: disputePhoto.id,
      key: disputePhoto.key,
      bookingId: disputePhoto.bookingId,
      side: disputePhoto.side,
    })
    .from(disputePhoto)
    .where(inArray(disputePhoto.bookingId, ids));
  const theirs = pictures.filter((one) => one.side === side(one.bookingId));
  if (theirs.length) {
    await tx.delete(disputePhoto).where(
      inArray(
        disputePhoto.id,
        theirs.map((one) => one.id),
      ),
    );
  }
  for (const [id, role] of ids.map((one) => [one, side(one)] as const)) {
    // They opened it: what they wrote goes. The other side opened it: their answer goes.
    await tx
      .update(dispute)
      .set({
        description: sql`case when ${dispute.openedBy} = ${role} then '' else ${dispute.description} end`,
        response: sql`case when ${dispute.openedBy} = ${role} then ${dispute.response} else null end`,
      })
      .where(eq(dispute.bookingId, id));
  }

  const tombstone = `deleted-${randomUUID()}`;
  await tx.insert(user).values({
    id: tombstone,
    name: DELETED_ACCOUNT,
    email: `${tombstone}@deleted.invalid`,
    deletedAt: new Date(),
  });
  await tx
    .update(booking)
    .set({ ownerId: tombstone, pets: [], message: null })
    .where(and(inArray(booking.id, asOwner.length ? asOwner : ['-']), eq(booking.ownerId, userId)));
  await tx
    .update(booking)
    .set({ sitterId: tombstone })
    .where(and(inArray(booking.id, ids), eq(booking.sitterId, userId)));
  return theirs.map((one) => one.key);
}

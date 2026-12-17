import { createHash } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import {
  and,
  asc,
  count,
  desc,
  eq,
  getTableColumns,
  gte,
  inArray,
  isNotNull,
  isNull,
  max,
  min,
  ne,
  notExists,
  or,
  sql,
} from 'drizzle-orm';
import { DATABASE, type Database } from '../../../database/database.module.js';
import { seenAsSitter } from '../../../database/profile-visibility.js';
import {
  booking,
  galleryPhoto,
  profile,
  profileCopy,
  profileCopyPhoto,
  profileMeasure,
  removedPhoto,
  reportDecision,
  sitterOffer,
  suspension,
  textDecision,
  textReport,
  user,
} from '../../../database/schema.js';
import { suspendedNow, suspensionInForce } from '../../../database/suspension.js';
import { galleryOf } from '../../gallery/adapters/drizzle-gallery-repository.js';
import { reportedKey } from '../../media/domain/photo.js';
import { suspend } from '../../moderation/adapters/suspend.js';
import { initial, publicName } from '../../profiles/domain/profile.js';
import type { NewReport } from '../../reports/application/take-report.js';
import {
  type ProfileDecided,
  type ProfileDecision,
  type ProfileFile,
  ProfileReportRepository,
  type ShownProfile,
} from '../application/profile-report-repository.port.js';
import {
  hiddenParts,
  measuredOn,
  measuresInForce,
  PROFILE_PARTS,
  type ProfileOutcome,
  type ProfileReportReason,
  type ProfileState,
} from '../domain/profile-report.js';

const listed = {
  sitterId: profile.userId,
  firstName: profile.firstName,
  lastName: profile.lastName,
  photoKey: profile.photoKey,
};

const measureOf = (state: ProfileState) => ({
  hidden: state.hidden,
  photoRemoved: state.photoBanned,
  galleryRemoved: state.galleryBanned,
});

/** Two copies can show the same file, which goes away with the last one. */
async function unusedIn(db: Pick<Database, 'select'>, asked: string[]): Promise<string[]> {
  const keys = [...new Set(asked)];
  if (keys.length === 0) return [];
  const used = [
    ...(await db
      .select({ key: profileCopy.photoKey })
      .from(profileCopy)
      .where(inArray(profileCopy.photoKey, keys))),
    ...(await db
      .select({ key: profileCopyPhoto.photoKey })
      .from(profileCopyPhoto)
      .where(inArray(profileCopyPhoto.photoKey, keys))),
  ];
  return keys.filter((key) => !used.some((one) => one.key === key));
}

@Injectable()
export class DrizzleProfileReportRepository extends ProfileReportRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {
    super();
  }

  async shown(sitterId: string) {
    const [found] = await this.db
      .select({
        sitterId: profile.userId,
        firstName: profile.firstName,
        lastName: profile.lastName,
        city: profile.city,
        description: sitterOffer.description,
        photoKey: profile.photoKey,
        email: user.email,
      })
      .from(profile)
      .innerJoin(sitterOffer, eq(sitterOffer.userId, profile.userId))
      .innerJoin(user, eq(user.id, profile.userId))
      .where(and(eq(profile.userId, sitterId), seenAsSitter));
    return found ? { ...found, gallery: await galleryOf(this.db, sitterId) } : null;
  }

  async add(report: NewReport<ProfileReportReason>, profile: ShownProfile) {
    const { sitterId } = profile;
    return this.db.transaction(async (tx) => {
      // The unique indexes decide when two arrive together.
      const [added] = await tx
        .insert(textReport)
        .values({ ...report, sitterId })
        .onConflictDoNothing()
        .returning({ id: textReport.id });
      if (!added) return 'ALREADY_REPORTED' as const;

      const copyId = await this.copy(tx, profile);
      await tx.update(textReport).set({ copyId }).where(eq(textReport.id, added.id));
      return 'ADDED' as const;
    });
  }

  async queue() {
    const since = min(textReport.createdAt);
    const rows = await this.db
      .select({ ...listed, reports: count(), since })
      .from(textReport)
      .innerJoin(profile, eq(profile.userId, textReport.sitterId))
      .where(eq(textReport.status, 'open'))
      .groupBy(profile.userId)
      .orderBy(asc(since));
    return rows.map(({ lastName, since, ...row }) => ({
      ...row,
      lastInitial: initial(lastName),
      since: since as Date,
    }));
  }

  async measured(limit: number) {
    const suspended = this.db
      .select({ userId: suspension.userId, since: max(suspension.createdAt).as('since') })
      .from(suspension)
      .innerJoin(textDecision, eq(textDecision.id, suspension.reportId))
      .where(and(eq(textDecision.target, 'profile'), suspensionInForce))
      .groupBy(suspension.userId)
      .as('suspended');
    const cleared = this.db
      .select({
        userId: removedPhoto.userId,
        since: max(removedPhoto.removedAt).as('cleared_since'),
      })
      .from(removedPhoto)
      .groupBy(removedPhoto.userId)
      .as('cleared');
    // `greatest` skips those that are empty.
    const measuredAt =
      sql`greatest(${profileMeasure.hiddenAt}, ${profileMeasure.photoAt}, ${cleared.since}, ${suspended.since})`.mapWith(
        profileMeasure.hiddenAt,
      );
    const rows = await this.db
      .select({
        ...listed,
        description: sitterOffer.description,
        hiddenName: profileMeasure.hiddenName,
        hiddenDescription: profileMeasure.hiddenDescription,
        photoRemoved: isNotNull(profileMeasure.photoHash).mapWith(Boolean),
        galleryRemoved: isNotNull(cleared.userId).mapWith(Boolean),
        suspended: isNotNull(suspended.userId).mapWith(Boolean),
        measuredAt,
      })
      .from(profile)
      .leftJoin(profileMeasure, eq(profileMeasure.userId, profile.userId))
      .leftJoin(cleared, eq(cleared.userId, profile.userId))
      .leftJoin(suspended, eq(suspended.userId, profile.userId))
      .leftJoin(sitterOffer, eq(sitterOffer.userId, profile.userId))
      .where(
        or(
          isNotNull(profileMeasure.userId),
          isNotNull(cleared.userId),
          isNotNull(suspended.userId),
        ),
      )
      .orderBy(desc(measuredAt))
      .limit(limit);
    return rows.map(({ lastName, hiddenName, hiddenDescription, description, ...row }) => {
      const hidden = hiddenParts(
        { name: hiddenName, description: hiddenDescription },
        { name: publicName(row.firstName, lastName), description: description ?? '' },
      );
      return {
        ...row,
        lastInitial: initial(lastName),
        hidden,
        // Photos of the gallery that were removed leave nothing to correct.
        corrected:
          !row.suspended &&
          (row.photoRemoved || hiddenName !== null || hiddenDescription !== null) &&
          hidden.length === 0 &&
          (!row.photoRemoved || row.photoKey !== null),
      };
    });
  }

  async file(sitterId: string, adminId: string): Promise<ProfileFile | null> {
    const found = await this.standing(this.db, sitterId, adminId);
    if (!found) return null;
    const { shown, visible, state, involved, version, decisions } = found;
    const { photoKey: copied, sitterId: _, ...copy } = getTableColumns(profileCopy);
    const copies = await this.db
      .select({ ...copy, hasPhoto: isNotNull(copied).mapWith(Boolean) })
      .from(profileCopy)
      .where(eq(profileCopy.sitterId, sitterId))
      .orderBy(asc(profileCopy.createdAt));
    const pictures = await this.db
      .select({
        copyId: profileCopyPhoto.copyId,
        position: profileCopyPhoto.position,
        caption: profileCopyPhoto.caption,
        photoKey: profileCopyPhoto.photoKey,
      })
      .from(profileCopyPhoto)
      .innerJoin(profileCopy, eq(profileCopy.id, profileCopyPhoto.copyId))
      .where(eq(profileCopy.sitterId, sitterId))
      .orderBy(asc(profileCopyPhoto.position));
    const reports = await this.db
      .select({
        reason: textReport.reason,
        details: textReport.details,
        withAccount: isNotNull(textReport.reporterId).mapWith(Boolean),
        open: eq(textReport.status, 'open').mapWith(Boolean),
        copyId: textReport.copyId,
        createdAt: textReport.createdAt,
      })
      .from(textReport)
      .where(eq(textReport.sitterId, sitterId))
      .orderBy(asc(textReport.createdAt));
    const [inForce] = await this.db
      .select({ id: suspension.id, until: suspension.until })
      .from(suspension)
      .where(and(eq(suspension.userId, sitterId), suspensionInForce))
      .orderBy(desc(suspension.createdAt))
      .limit(1);
    const { firstName, lastName, city, description, photoKey, gallery } = shown;
    return {
      state,
      involved,
      now: { firstName, lastInitial: initial(lastName), city, description, photoKey, gallery },
      version,
      visible,
      measure: measureOf(state),
      suspension: inForce ?? null,
      copies: copies.map((one) => ({
        ...one,
        gallery: pictures
          .filter(({ copyId }) => copyId === one.id)
          .map(({ position, caption, photoKey: kept }) => ({
            position,
            caption,
            id: gallery.find((photo) => reportedKey(photo.photoKey) === kept)?.id ?? null,
          })),
      })),
      reports,
      decisions,
    };
  }

  async copyPhoto(copyId: string, position?: number) {
    if (position !== undefined) {
      const [one] = await this.db
        .select({ key: profileCopyPhoto.photoKey })
        .from(profileCopyPhoto)
        .where(and(eq(profileCopyPhoto.copyId, copyId), eq(profileCopyPhoto.position, position)));
      return one?.key ?? null;
    }
    const [found] = await this.db
      .select({ key: profileCopy.photoKey })
      .from(profileCopy)
      .where(eq(profileCopy.id, copyId));
    return found?.key ?? null;
  }

  async photoOf(sitterId: string) {
    const [found] = await this.db
      .select({ key: profile.photoKey })
      .from(profile)
      .where(eq(profile.userId, sitterId));
    return found?.key ?? null;
  }

  async sawRemoval(sitterId: string) {
    await this.db
      .update(removedPhoto)
      .set({ seenAt: sql`now()` })
      .where(and(eq(removedPhoto.userId, sitterId), isNull(removedPhoto.seenAt)));
  }

  async galleryKeys(sitterId: string, ids: readonly string[]) {
    const gallery = await galleryOf(this.db, sitterId);
    return gallery.filter((one) => ids.includes(one.id)).map((one) => one.photoKey);
  }

  async decide<Problem extends string>(
    decision: ProfileDecision & { print: string | null; galleryPrints: string[]; today: string },
    check: (state: ProfileState, involved: boolean) => Problem | null,
  ) {
    const { sitterId, adminId, outcomes, hide, photos, reason, print, until, today } = decision;
    return this.db.transaction(async (tx) => {
      // Holds the person, so that a new report waits, and what the profile shows, so that it stays as
      // it was looked at until this is done.
      const [sitter] = await tx
        .select({ email: user.email })
        .from(user)
        .where(eq(user.id, sitterId))
        .for('update');
      await tx
        .select({ id: profile.userId })
        .from(profile)
        .where(eq(profile.userId, sitterId))
        .for('update');
      await tx
        .select({ id: sitterOffer.userId })
        .from(sitterOffer)
        .where(eq(sitterOffer.userId, sitterId))
        .for('update');
      const found = sitter && (await this.standing(tx, sitterId, adminId));
      if (!found) return 'NOT_FOUND' as const;
      const { shown, state } = found;
      const problem = check(state, found.involved);
      if (problem) return problem;
      if (found.version !== decision.version) return 'PROFILE_CHANGED' as const;
      const reporters = await this.reporters(
        tx,
        sitterId,
        outcomes.includes('restored') ? measuredOn(found.decisions) : [],
      );

      const now = new Date();
      const lines = outcomes.map((outcome) => ({
        id: crypto.randomUUID(),
        target: 'profile',
        targetId: sitterId,
        decidedBy: adminId,
        outcome,
        reason,
        decidedAt: now,
      }));
      await tx.insert(textDecision).values(lines);

      if (outcomes.includes('restored')) {
        await tx.delete(profileMeasure).where(eq(profileMeasure.userId, sitterId));
        await tx.delete(removedPhoto).where(eq(removedPhoto.userId, sitterId));
      }
      let toChange: ProfileDecided['toChange'] = null;
      if (outcomes.includes('hidden')) {
        // What they were asked before and have not changed yet still counts, and so does why.
        const pending = state.hidden.filter((part) => !hide.includes(part));
        toChange = {
          parts: PROFILE_PARTS.filter((part) => hide.includes(part) || pending.includes(part)),
          reason: pending.length > 0 ? `${found.hiddenReason}\n\n${reason}` : reason,
        };
        await this.measure(tx, sitterId, {
          ...(hide.includes('name') && {
            hiddenName: publicName(shown.firstName, shown.lastName),
          }),
          ...(hide.includes('description') && { hiddenDescription: shown.description }),
          hiddenBy: adminId,
          hiddenAt: now,
          hiddenReason: toChange.reason,
        });
      }
      const removed = outcomes.includes('photo_removed') ? shown.photoKey : null;
      const cleared = outcomes.includes('gallery_removed')
        ? shown.gallery.filter((one) => photos.includes(one.id))
        : [];
      // What is about to go, for whoever looks again if the sitter asks for it.
      if (removed || cleared.length > 0) await this.copy(tx, shown);
      if (cleared.length > 0) {
        const removal = { reason, removedBy: adminId, removedAt: now, seenAt: null };
        // The same picture can be twice in a gallery, or be what is left of one removed before.
        const prints = [...new Set(decision.galleryPrints)];
        await tx
          .insert(removedPhoto)
          .values(prints.map((photoHash) => ({ userId: sitterId, photoHash, ...removal })))
          .onConflictDoUpdate({
            target: [removedPhoto.userId, removedPhoto.photoHash],
            set: removal,
          });
        await tx.delete(galleryPhoto).where(
          and(
            eq(galleryPhoto.userId, sitterId),
            inArray(
              galleryPhoto.id,
              cleared.map((one) => one.id),
            ),
          ),
        );
      }
      if (removed) {
        await this.measure(tx, sitterId, {
          photoHash: print,
          photoBy: adminId,
          photoAt: now,
          photoReason: reason,
        });
        await tx
          .update(profile)
          .set({ photoKey: null, updatedAt: now })
          .where(eq(profile.userId, sitterId));
      }
      await tx
        .update(textReport)
        .set({ status: 'resolved', updatedAt: now })
        .where(and(eq(textReport.sitterId, sitterId), eq(textReport.status, 'open')));
      const decided = {
        sitterEmail: sitter.email,
        reporters,
        toChange,
        before: measureOf(state),
        removedPhoto: removed,
        removedGallery: cleared.map((one) => one.photoKey),
        suspended: null,
      };
      if (!outcomes.includes('suspended')) return decided;

      // The case is this decision, and it goes to the record of sanctions with the rest (spec 011).
      const caseId = lines[0]?.id ?? crypto.randomUUID();
      await tx.insert(reportDecision).values({
        id: crypto.randomUUID(),
        reportId: caseId,
        subjectId: sitterId,
        decidedBy: adminId,
        outcome: 'suspension',
        reason,
        suspendedUntil: until,
      });
      const suspended = await suspend(tx, { subjectId: sitterId, caseId, reason, until, today });
      return { ...decided, suspended };
    });
  }

  /**
   * Those with an open report, and those whose report was closed by one of the decisions of `on`.
   * The ones without an account are erased some time after the decision (FR-014).
   */
  private reporters(db: Pick<Database, 'select'>, sitterId: string, on: Date[]) {
    return db
      .select({
        email: sql<string>`coalesce(${user.email}, ${textReport.email})`,
        reportedAt: textReport.createdAt,
      })
      .from(textReport)
      .leftJoin(user, eq(user.id, textReport.reporterId))
      .where(
        and(
          eq(textReport.sitterId, sitterId),
          or(eq(textReport.status, 'open'), inArray(textReport.updatedAt, on)),
          or(isNotNull(user.email), isNotNull(textReport.email)),
        ),
      );
  }

  private async measure(
    tx: Pick<Database, 'insert'>,
    userId: string,
    values: Partial<typeof profileMeasure.$inferInsert>,
  ) {
    await tx
      .insert(profileMeasure)
      .values({ ...values, userId })
      .onConflictDoUpdate({
        target: profileMeasure.userId,
        set: { ...values, updatedAt: sql`now()` },
      });
  }

  async forgetCopies(months: number) {
    const before = sql`now() - make_interval(months => ${months})`;
    // Nothing else changes a report after the decision that closed it.
    const due = notExists(
      this.db
        .select({ id: textReport.id })
        .from(textReport)
        .where(
          and(
            eq(textReport.copyId, profileCopy.id),
            or(ne(textReport.status, 'resolved'), gte(textReport.updatedAt, before)),
          ),
        ),
    );
    return this.db.transaction(async (tx) => {
      const locked = await tx
        .select({ id: profileCopy.id })
        .from(profileCopy)
        .where(due)
        .for('update', { skipLocked: true });
      if (locked.length === 0) return [];
      // Asked again now that nobody can report over them: a report may have come in meanwhile.
      const ids = locked.map((one) => one.id);
      const pictures = await tx
        .select({ copyId: profileCopyPhoto.copyId, key: profileCopyPhoto.photoKey })
        .from(profileCopyPhoto)
        .where(inArray(profileCopyPhoto.copyId, ids));
      const gone = await tx
        .delete(profileCopy)
        .where(and(inArray(profileCopy.id, ids), due))
        .returning({ id: profileCopy.id, key: profileCopy.photoKey });
      const erased = new Set(gone.map((one) => one.id));
      return unusedIn(tx, [
        ...gone.flatMap((one) => one.key ?? []),
        ...pictures.filter((one) => erased.has(one.copyId)).map((one) => one.key),
      ]);
    });
  }

  unused(keys: string[]) {
    return unusedIn(this.db, keys);
  }

  /** The copy of what the profile shows: the last one, if nothing changed since. */
  private async copy(tx: Pick<Database, 'select' | 'insert'>, now: ShownProfile): Promise<string> {
    const { sitterId } = now;
    const shown = {
      firstName: now.firstName,
      lastInitial: initial(now.lastName),
      city: now.city,
      description: now.description,
      photoKey: now.photoKey && reportedKey(now.photoKey),
    };
    const gallery = now.gallery.map(({ photoKey, caption }, position) => ({
      position,
      photoKey: reportedKey(photoKey),
      caption,
    }));
    const [last] = await tx
      .select()
      .from(profileCopy)
      .where(eq(profileCopy.sitterId, sitterId))
      .orderBy(desc(profileCopy.createdAt))
      .limit(1)
      // Not one that is being erased.
      .for('key share');
    const parts = Object.keys(shown) as (keyof typeof shown)[];
    if (last && parts.every((part) => last[part] === shown[part])) {
      const { copyId: _, ...picture } = getTableColumns(profileCopyPhoto);
      const before = await tx
        .select(picture)
        .from(profileCopyPhoto)
        .where(eq(profileCopyPhoto.copyId, last.id))
        .orderBy(asc(profileCopyPhoto.position));
      const same = ({ position, photoKey, caption }: (typeof before)[number]) =>
        gallery[position]?.photoKey === photoKey && gallery[position].caption === caption;
      if (before.length === gallery.length && before.every(same)) return last.id;
    }
    const id = crypto.randomUUID();
    await tx.insert(profileCopy).values({ id, sitterId, ...shown });
    if (gallery.length > 0) {
      await tx.insert(profileCopyPhoto).values(gallery.map((one) => ({ ...one, copyId: id })));
    }
    return id;
  }

  /** How the profile is, and what this administrator has to do with it. Null without a profile. */
  private async standing(
    db: Pick<Database, 'select' | '$count'>,
    sitterId: string,
    adminId: string,
  ) {
    const [row] = await db
      .select({
        firstName: profile.firstName,
        lastName: profile.lastName,
        city: profile.city,
        description: sql<string>`coalesce(${sitterOffer.description}, '')`,
        photoKey: profile.photoKey,
        visible: sql<boolean>`(${seenAsSitter} and ${sitterOffer.userId} is not null)`,
        suspended: suspendedNow(profile.userId).mapWith(Boolean),
        hiddenName: profileMeasure.hiddenName,
        hiddenDescription: profileMeasure.hiddenDescription,
        hiddenReason: profileMeasure.hiddenReason,
        photoHash: profileMeasure.photoHash,
      })
      .from(profile)
      .leftJoin(sitterOffer, eq(sitterOffer.userId, profile.userId))
      .leftJoin(profileMeasure, eq(profileMeasure.userId, profile.userId))
      .where(eq(profile.userId, sitterId));
    if (!row) return null;
    const { visible, suspended, hiddenName, hiddenDescription, hiddenReason, photoHash, ...shown } =
      row;
    const gallery = await galleryOf(db, sitterId);
    const rows = await db
      .select({
        outcome: textDecision.outcome,
        reason: textDecision.reason,
        decidedAt: textDecision.decidedAt,
        decidedBy: textDecision.decidedBy,
      })
      .from(textDecision)
      .where(and(eq(textDecision.target, 'profile'), eq(textDecision.targetId, sitterId)))
      .orderBy(asc(textDecision.decidedAt), asc(textDecision.outcome));
    const decisions = rows.map((one) => ({ ...one, outcome: one.outcome as ProfileOutcome }));
    const measures = {
      hidden: hiddenParts(
        { name: hiddenName, description: hiddenDescription },
        { name: publicName(shown.firstName, shown.lastName), description: shown.description },
      ),
      photoBanned: photoHash !== null,
      galleryBanned: (await db.$count(removedPhoto, eq(removedPhoto.userId, sitterId))) > 0,
    };
    const state: ProfileState = {
      ...measures,
      hasPhoto: shown.photoKey !== null,
      gallery: gallery.map((one) => one.id),
      suspended,
      measuresBy: measuresInForce(decisions, measures),
      openReports: await db.$count(
        textReport,
        and(eq(textReport.sitterId, sitterId), eq(textReport.status, 'open')),
      ),
    };
    return {
      shown: { ...shown, sitterId, gallery },
      visible,
      hiddenReason,
      decisions,
      state,
      involved: sitterId === adminId || (await this.involved(db, sitterId, adminId)),
      version: createHash('sha256')
        .update(
          JSON.stringify([
            shown.firstName,
            shown.lastName,
            shown.city,
            shown.description,
            shown.photoKey,
            gallery.map(({ photoKey, caption }) => [photoKey, caption]),
          ]),
        )
        .digest('hex'),
    };
  }

  /** They reported this profile, with their account or with their email, or have or had a booking. */
  private async involved(db: Pick<Database, '$count'>, sitterId: string, adminId: string) {
    const reported = await db.$count(
      textReport,
      and(
        eq(textReport.sitterId, sitterId),
        or(
          eq(textReport.reporterId, adminId),
          sql`${textReport.email} = (select lower(email) from "user" where id = ${adminId})`,
        ),
      ),
    );
    const booked = await db.$count(
      booking,
      or(
        and(eq(booking.ownerId, adminId), eq(booking.sitterId, sitterId)),
        and(eq(booking.ownerId, sitterId), eq(booking.sitterId, adminId)),
      ),
    );
    return reported > 0 || booked > 0;
  }
}

import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq } from 'drizzle-orm';
import { DATABASE, type Database } from '../../../database/database.module.js';
import { seenAsSitter } from '../../../database/profile-visibility.js';
import { profile, profileCopy, sitterOffer, textReport, user } from '../../../database/schema.js';
import { reportedKey } from '../../media/domain/photo.js';
import { initial } from '../../profiles/domain/profile.js';
import type { NewReport } from '../../reports/application/take-report.js';
import {
  ProfileReportRepository,
  type ShownProfile,
} from '../application/profile-report-repository.port.js';
import type { ProfileReportReason } from '../domain/profile-report.js';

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
    return found ?? null;
  }

  async add(report: NewReport<ProfileReportReason>, profile: ShownProfile) {
    const shown = {
      firstName: profile.firstName,
      lastInitial: initial(profile.lastName),
      city: profile.city,
      description: profile.description,
      photoKey: profile.photoKey && reportedKey(profile.photoKey),
    };
    const { sitterId } = profile;
    return this.db.transaction(async (tx) => {
      // The unique indexes decide when two arrive together.
      const [added] = await tx
        .insert(textReport)
        .values({ ...report, sitterId })
        .onConflictDoNothing()
        .returning({ id: textReport.id });
      if (!added) return 'ALREADY_REPORTED' as const;

      const [last] = await tx
        .select()
        .from(profileCopy)
        .where(eq(profileCopy.sitterId, sitterId))
        .orderBy(desc(profileCopy.createdAt))
        .limit(1);
      const parts = Object.keys(shown) as (keyof typeof shown)[];
      let copyId = last && parts.every((part) => last[part] === shown[part]) ? last.id : null;
      if (!copyId) {
        copyId = crypto.randomUUID();
        await tx.insert(profileCopy).values({ id: copyId, sitterId, ...shown });
      }
      await tx.update(textReport).set({ copyId }).where(eq(textReport.id, added.id));
      return 'ADDED' as const;
    });
  }
}

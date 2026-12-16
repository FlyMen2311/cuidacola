import { Logger, Module } from '@nestjs/common';
import { Mailer } from '../identity/application/mailer.port.js';
import { IdentityModule } from '../identity/identity.module.js';
import { PhotoLibrary } from '../media/application/photo-library.js';
import { MediaModule } from '../media/media.module.js';
import { Moderation } from '../moderation/application/moderation.js';
import { ModerationModule } from '../moderation/moderation.module.js';
import { DrizzleProfileReportRepository } from './adapters/drizzle-profile-report-repository.js';
import { ProfileReportsController } from './adapters/profile-reports.controller.js';
import { ProfileReportRepository } from './application/profile-report-repository.port.js';
import { ProfileReports } from './application/profile-reports.js';

@Module({
  imports: [IdentityModule, MediaModule, ModerationModule],
  controllers: [ProfileReportsController],
  providers: [
    { provide: ProfileReportRepository, useClass: DrizzleProfileReportRepository },
    {
      provide: ProfileReports,
      useFactory: (
        repository: ProfileReportRepository,
        photos: PhotoLibrary,
        moderation: Moderation,
        mailer: Mailer,
      ) => {
        const logger = new Logger('ProfileReports');
        return new ProfileReports(repository, photos, moderation, mailer, (message) =>
          logger.error(message),
        );
      },
      inject: [ProfileReportRepository, PhotoLibrary, Moderation, Mailer],
    },
  ],
  exports: [ProfileReports],
})
export class ProfileReportsModule {}

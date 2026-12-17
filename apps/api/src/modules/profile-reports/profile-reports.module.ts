import { Logger, Module, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { env } from '../../config/env.js';
import { Mailer } from '../identity/application/mailer.port.js';
import { IdentityModule } from '../identity/identity.module.js';
import { PhotoLibrary } from '../media/application/photo-library.js';
import { MediaModule } from '../media/media.module.js';
import { Moderation } from '../moderation/application/moderation.js';
import { ModerationModule } from '../moderation/moderation.module.js';
import { DrizzleProfileReportRepository } from './adapters/drizzle-profile-report-repository.js';
import {
  MyMeasureController,
  ProfileReportsController,
} from './adapters/profile-reports.controller.js';
import { ProfileReportRepository } from './application/profile-report-repository.port.js';
import { ProfileReports } from './application/profile-reports.js';

const EVERY_MS = 60 * 60_000;

@Module({
  imports: [IdentityModule, MediaModule, ModerationModule],
  controllers: [ProfileReportsController, MyMeasureController],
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
        // The page lives in the web app, which is the first origin the API is told about.
        const editUrl = `${env().WEB_ORIGINS[0]}/account`;
        return new ProfileReports(repository, photos, moderation, mailer, editUrl, (message) =>
          logger.error(message),
        );
      },
      inject: [ProfileReportRepository, PhotoLibrary, Moderation, Mailer],
    },
  ],
  exports: [ProfileReports],
})
export class ProfileReportsModule implements OnModuleInit, OnModuleDestroy {
  private timer?: NodeJS.Timeout;

  constructor(private readonly reports: ProfileReports) {}

  onModuleInit() {
    this.timer = setInterval(() => {
      this.reports
        .forgetCopies()
        .catch((error) => console.error('forgetting copies of profiles failed', error));
    }, EVERY_MS);
    this.timer.unref();
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }
}

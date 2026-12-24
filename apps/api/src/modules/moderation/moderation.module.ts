import { Logger, Module } from '@nestjs/common';
import { env } from '../../config/env.js';
import { BookingNotifier } from '../bookings/application/booking-notifier.port.js';
import { BookingsModule } from '../bookings/bookings.module.js';
import { Mailer } from '../identity/application/mailer.port.js';
import { IdentityModule } from '../identity/identity.module.js';
import { AppealLinks } from './adapters/appeal-links.js';
import { AppealsController } from './adapters/appeals.controller.js';
import { DrizzleModerationRepository } from './adapters/drizzle-moderation-repository.js';
import { Moderation } from './application/moderation.js';
import { ModerationRepository } from './application/moderation-repository.port.js';

@Module({
  imports: [IdentityModule, BookingsModule],
  controllers: [AppealsController],
  providers: [
    { provide: AppealLinks, useFactory: () => new AppealLinks(env().AUTH_SECRET) },
    { provide: ModerationRepository, useClass: DrizzleModerationRepository },
    {
      provide: Moderation,
      useFactory: (
        repository: ModerationRepository,
        mailer: Mailer,
        notifier: BookingNotifier,
        links: AppealLinks,
      ) => {
        const logger = new Logger('Moderation');
        // The page lives in the web app, which is the first origin the API is told about.
        const web = env().WEB_ORIGINS[0];
        return new Moderation(
          repository,
          mailer,
          notifier,
          (id, expires) => `${web}/appeal?token=${links.token(id, expires)}`,
          `${web}/sign-in`,
          (message) => logger.error(message),
        );
      },
      inject: [ModerationRepository, Mailer, BookingNotifier, AppealLinks],
    },
  ],
  exports: [Moderation],
})
export class ModerationModule {}

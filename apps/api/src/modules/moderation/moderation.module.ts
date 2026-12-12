import { Logger, Module } from '@nestjs/common';
import { BookingNotifier } from '../bookings/application/booking-notifier.port.js';
import { BookingsModule } from '../bookings/bookings.module.js';
import { Mailer } from '../identity/application/mailer.port.js';
import { IdentityModule } from '../identity/identity.module.js';
import { DrizzleModerationRepository } from './adapters/drizzle-moderation-repository.js';
import { Moderation } from './application/moderation.js';
import { ModerationRepository } from './application/moderation-repository.port.js';

@Module({
  imports: [IdentityModule, BookingsModule],
  providers: [
    { provide: ModerationRepository, useClass: DrizzleModerationRepository },
    {
      provide: Moderation,
      useFactory: (repository: ModerationRepository, mailer: Mailer, notifier: BookingNotifier) => {
        const logger = new Logger('Moderation');
        return new Moderation(repository, mailer, notifier, (message) => logger.error(message));
      },
      inject: [ModerationRepository, Mailer, BookingNotifier],
    },
  ],
  exports: [Moderation],
})
export class ModerationModule {}

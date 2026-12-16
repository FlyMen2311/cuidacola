import { Logger, Module, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { BookingNotifier } from '../bookings/application/booking-notifier.port.js';
import { BookingRepository } from '../bookings/application/booking-repository.port.js';
import { BookingsModule } from '../bookings/bookings.module.js';
import { Mailer } from '../identity/application/mailer.port.js';
import { IdentityModule } from '../identity/identity.module.js';
import { DrizzleReplyReportRepository } from './adapters/drizzle-reply-report-repository.js';
import { DrizzleReviewReportRepository } from './adapters/drizzle-review-report-repository.js';
import { DrizzleReviewRepository } from './adapters/drizzle-review-repository.js';
import { ReplyReportsController } from './adapters/reply-reports.controller.js';
import { ReviewReportsController } from './adapters/review-reports.controller.js';
import { ReviewsController } from './adapters/reviews.controller.js';
import { ReplyReportRepository } from './application/reply-report-repository.port.js';
import { ReplyReports } from './application/reply-reports.js';
import { ReviewReportRepository } from './application/review-report-repository.port.js';
import { ReviewReports } from './application/review-reports.js';
import { ReviewRepository } from './application/review-repository.port.js';
import { Reviews } from './application/reviews.js';

const EVERY_MS = 60 * 60_000;

@Module({
  imports: [IdentityModule, BookingsModule],
  controllers: [ReviewsController, ReplyReportsController, ReviewReportsController],
  providers: [
    { provide: ReplyReportRepository, useClass: DrizzleReplyReportRepository },
    {
      provide: ReplyReports,
      useFactory: (repository: ReplyReportRepository, mailer: Mailer) => {
        const logger = new Logger('ReplyReports');
        return new ReplyReports(repository, mailer, (message) => logger.error(message));
      },
      inject: [ReplyReportRepository, Mailer],
    },
    { provide: ReviewReportRepository, useClass: DrizzleReviewReportRepository },
    {
      provide: ReviewReports,
      useFactory: (repository: ReviewReportRepository, mailer: Mailer) => {
        const logger = new Logger('ReviewReports');
        return new ReviewReports(repository, mailer, (message) => logger.error(message));
      },
      inject: [ReviewReportRepository, Mailer],
    },
    { provide: ReviewRepository, useClass: DrizzleReviewRepository },
    {
      provide: Reviews,
      useFactory: (
        bookings: BookingRepository,
        repository: ReviewRepository,
        notifier: BookingNotifier,
      ) => new Reviews(bookings, repository, notifier),
      inject: [BookingRepository, ReviewRepository, BookingNotifier],
    },
  ],
  exports: [ReplyReports, ReviewReports],
})
export class ReviewsModule implements OnModuleInit, OnModuleDestroy {
  private timer?: NodeJS.Timeout;

  constructor(private readonly reports: ReplyReports) {}

  onModuleInit() {
    this.timer = setInterval(() => {
      this.reports
        .forgetContacts()
        .catch((error) => console.error('forgetting report contacts failed', error));
    }, EVERY_MS);
    this.timer.unref();
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }
}

import { Module } from '@nestjs/common';
import { BookingRepository } from '../bookings/application/booking-repository.port.js';
import { BookingsModule } from '../bookings/bookings.module.js';
import { IdentityModule } from '../identity/identity.module.js';
import { DrizzleReviewRepository } from './adapters/drizzle-review-repository.js';
import { ReviewsController } from './adapters/reviews.controller.js';
import { ReviewRepository } from './application/review-repository.port.js';
import { Reviews } from './application/reviews.js';

@Module({
  imports: [IdentityModule, BookingsModule],
  controllers: [ReviewsController],
  providers: [
    { provide: ReviewRepository, useClass: DrizzleReviewRepository },
    {
      provide: Reviews,
      useFactory: (bookings: BookingRepository, repository: ReviewRepository) =>
        new Reviews(bookings, repository),
      inject: [BookingRepository, ReviewRepository],
    },
  ],
})
export class ReviewsModule {}

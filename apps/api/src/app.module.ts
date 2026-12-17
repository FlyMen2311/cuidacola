import { Module } from '@nestjs/common';
import { DatabaseModule } from './database/database.module.js';
import { AdminModule } from './modules/admin/admin.module.js';
import { BlocksModule } from './modules/blocks/blocks.module.js';
import { BookingsModule } from './modules/bookings/bookings.module.js';
import { DisputesModule } from './modules/disputes/disputes.module.js';
import { GalleryModule } from './modules/gallery/gallery.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { IdentityModule } from './modules/identity/identity.module.js';
import { PaymentsModule } from './modules/payments/payments.module.js';
import { PetsModule } from './modules/pets/pets.module.js';
import { ProfileReportsModule } from './modules/profile-reports/profile-reports.module.js';
import { ProfilesModule } from './modules/profiles/profiles.module.js';
import { ReportsModule } from './modules/reports/reports.module.js';
import { ReviewsModule } from './modules/reviews/reviews.module.js';
import { SittersModule } from './modules/sitters/sitters.module.js';
import { RateLimitModule } from './rate-limit/rate-limit.module.js';

@Module({
  imports: [
    DatabaseModule,
    RateLimitModule,
    IdentityModule,
    ProfilesModule,
    SittersModule,
    GalleryModule,
    PetsModule,
    BookingsModule,
    ReviewsModule,
    ReportsModule,
    ProfileReportsModule,
    BlocksModule,
    PaymentsModule,
    AdminModule,
    DisputesModule,
    HealthModule,
  ],
})
export class AppModule {}

import { Module } from '@nestjs/common';
import { DisputesModule } from '../disputes/disputes.module.js';
import { IdentityModule } from '../identity/identity.module.js';
import { ModerationController } from '../moderation/adapters/moderation.controller.js';
import { ModerationModule } from '../moderation/moderation.module.js';
import { AdminRepliesController } from '../reviews/adapters/admin-replies.controller.js';
import { AdminReviewsController } from '../reviews/adapters/admin-reviews.controller.js';
import { ReviewsModule } from '../reviews/reviews.module.js';
import { AdminController } from './adapters/admin.controller.js';
import { AdminGuard } from './adapters/admin.guard.js';
import { DrizzleAdminRepository } from './adapters/drizzle-admin-repository.js';
import { AdminRepository } from './application/admin-repository.port.js';

@Module({
  imports: [IdentityModule, DisputesModule, ModerationModule, ReviewsModule],
  controllers: [
    AdminController,
    ModerationController,
    AdminRepliesController,
    AdminReviewsController,
  ],
  providers: [{ provide: AdminRepository, useClass: DrizzleAdminRepository }, AdminGuard],
})
export class AdminModule {}

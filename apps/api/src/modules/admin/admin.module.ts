import { Module } from '@nestjs/common';
import { DisputesModule } from '../disputes/disputes.module.js';
import { IdentityModule } from '../identity/identity.module.js';
import { AdminController } from './adapters/admin.controller.js';
import { AdminGuard } from './adapters/admin.guard.js';
import { DrizzleAdminRepository } from './adapters/drizzle-admin-repository.js';
import { AdminRepository } from './application/admin-repository.port.js';

@Module({
  imports: [IdentityModule, DisputesModule],
  controllers: [AdminController],
  providers: [{ provide: AdminRepository, useClass: DrizzleAdminRepository }, AdminGuard],
})
export class AdminModule {}

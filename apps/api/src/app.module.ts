import { Module } from '@nestjs/common';
import { DatabaseModule } from './database/database.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { IdentityModule } from './modules/identity/identity.module.js';
import { ProfilesModule } from './modules/profiles/profiles.module.js';

@Module({ imports: [DatabaseModule, IdentityModule, ProfilesModule, HealthModule] })
export class AppModule {}

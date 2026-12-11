import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/identity.module.js';
import { DrizzleProfileRepository } from './adapters/drizzle-profile-repository.js';
import { ProfilesController } from './adapters/profiles.controller.js';
import { ProfileRepository } from './application/profile-repository.port.js';
import { Profiles } from './application/profiles.js';

@Module({
  imports: [IdentityModule],
  controllers: [ProfilesController],
  providers: [
    { provide: ProfileRepository, useClass: DrizzleProfileRepository },
    {
      provide: Profiles,
      useFactory: (repository: ProfileRepository) => new Profiles(repository),
      inject: [ProfileRepository],
    },
  ],
})
export class ProfilesModule {}

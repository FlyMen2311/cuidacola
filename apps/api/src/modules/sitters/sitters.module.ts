import { Module } from '@nestjs/common';
import { env } from '../../config/env.js';
import { IdentityModule } from '../identity/identity.module.js';
import { areaNoise } from './adapters/area-noise.js';
import { DrizzleSitterRepository } from './adapters/drizzle-sitter-repository.js';
import { SittersController } from './adapters/sitters.controller.js';
import { SitterRepository } from './application/sitter-repository.port.js';
import { Sitters } from './application/sitters.js';

@Module({
  imports: [IdentityModule],
  controllers: [SittersController],
  exports: [SitterRepository],
  providers: [
    { provide: SitterRepository, useClass: DrizzleSitterRepository },
    {
      provide: Sitters,
      useFactory: (repository: SitterRepository) =>
        new Sitters(repository, areaNoise(env().AUTH_SECRET)),
      inject: [SitterRepository],
    },
  ],
})
export class SittersModule {}

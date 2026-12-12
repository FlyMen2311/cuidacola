import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/identity.module.js';
import { BlocksController } from './adapters/blocks.controller.js';
import { DrizzleBlockRepository } from './adapters/drizzle-block-repository.js';
import { BlockRepository } from './application/block-repository.port.js';
import { Blocks } from './application/blocks.js';

@Module({
  imports: [IdentityModule],
  controllers: [BlocksController],
  providers: [
    { provide: BlockRepository, useClass: DrizzleBlockRepository },
    {
      provide: Blocks,
      useFactory: (repository: BlockRepository) => new Blocks(repository),
      inject: [BlockRepository],
    },
  ],
  exports: [Blocks],
})
export class BlocksModule {}

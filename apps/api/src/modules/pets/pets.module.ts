import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/identity.module.js';
import { PhotoLibrary } from '../media/application/photo-library.js';
import { MediaModule } from '../media/media.module.js';
import { DrizzlePetRepository } from './adapters/drizzle-pet-repository.js';
import { PetsController } from './adapters/pets.controller.js';
import { PetRepository } from './application/pet-repository.port.js';
import { Pets } from './application/pets.js';

@Module({
  imports: [IdentityModule, MediaModule],
  controllers: [PetsController],
  exports: [PetRepository],
  providers: [
    { provide: PetRepository, useClass: DrizzlePetRepository },
    {
      provide: Pets,
      useFactory: (repository: PetRepository, library: PhotoLibrary) =>
        new Pets(repository, library),
      inject: [PetRepository, PhotoLibrary],
    },
  ],
})
export class PetsModule {}

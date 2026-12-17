import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/identity.module.js';
import { PhotoLibrary } from '../media/application/photo-library.js';
import { MediaModule } from '../media/media.module.js';
import { DrizzleGalleryRepository } from './adapters/drizzle-gallery-repository.js';
import { GalleryController } from './adapters/gallery.controller.js';
import { Gallery } from './application/gallery.js';
import { GalleryRepository } from './application/gallery-repository.port.js';

@Module({
  imports: [IdentityModule, MediaModule],
  controllers: [GalleryController],
  providers: [
    { provide: GalleryRepository, useClass: DrizzleGalleryRepository },
    {
      provide: Gallery,
      useFactory: (repository: GalleryRepository, library: PhotoLibrary) =>
        new Gallery(repository, library),
      inject: [GalleryRepository, PhotoLibrary],
    },
  ],
})
export class GalleryModule {}

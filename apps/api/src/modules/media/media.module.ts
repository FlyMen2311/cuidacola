import { Logger, Module } from '@nestjs/common';
import { DrizzleRecordedPhotos } from './adapters/drizzle-recorded-photos.js';
import { PhotosController } from './adapters/photos.controller.js';
import { S3PhotoStorage } from './adapters/s3-photo-storage.js';
import { SharpImageProcessor } from './adapters/sharp-image-processor.js';
import { ImageProcessor } from './application/image-processor.port.js';
import { PhotoLibrary } from './application/photo-library.js';
import { PhotoStorage } from './application/photo-storage.port.js';
import { RecordedPhotos } from './application/recorded-photos.port.js';

@Module({
  controllers: [PhotosController],
  providers: [
    { provide: PhotoStorage, useClass: S3PhotoStorage },
    { provide: ImageProcessor, useClass: SharpImageProcessor },
    { provide: RecordedPhotos, useClass: DrizzleRecordedPhotos },
    {
      provide: PhotoLibrary,
      useFactory: (storage: PhotoStorage, images: ImageProcessor) => {
        const logger = new Logger('Photos');
        return new PhotoLibrary(storage, images, (message) => logger.error(message));
      },
      inject: [PhotoStorage, ImageProcessor],
    },
  ],
  exports: [PhotoLibrary],
})
export class MediaModule {}

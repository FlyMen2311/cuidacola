import { Logger, Module, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { env } from '../../config/env.js';
import { DrizzleRecordedPhotos } from './adapters/drizzle-recorded-photos.js';
import { PhotosController } from './adapters/photos.controller.js';
import { S3PhotoStorage } from './adapters/s3-photo-storage.js';
import { SharpImageProcessor } from './adapters/sharp-image-processor.js';
import { ImageProcessor } from './application/image-processor.port.js';
import { PhotoLibrary } from './application/photo-library.js';
import { PhotoStorage } from './application/photo-storage.port.js';
import { madridDay, PhotoSweep, shouldSweepAt } from './application/photo-sweep.js';
import { RecordedPhotos } from './application/recorded-photos.port.js';

const CHECK_EVERY_MS = 15 * 60_000;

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
    {
      provide: PhotoSweep,
      useFactory: (storage: PhotoStorage, recorded: RecordedPhotos) => {
        const logger = new Logger('PhotoSweep');
        return new PhotoSweep(storage, recorded, {
          info: (message) => logger.log(message),
          error: (message) => logger.error(message),
        });
      },
      inject: [PhotoStorage, RecordedPhotos],
    },
  ],
  exports: [PhotoLibrary],
})
export class MediaModule implements OnModuleInit, OnModuleDestroy {
  private timer?: NodeJS.Timeout;
  private lastDay: string | null = null;

  constructor(private readonly sweep: PhotoSweep) {}

  onModuleInit() {
    const mode = env().PHOTO_SWEEP;
    if (mode === 'off') return;
    // Looks often, sweeps once a day at four in Madrid. Two copies of the API may both sweep: deleting
    // twice does no harm.
    this.timer = setInterval(() => {
      const now = new Date();
      if (!shouldSweepAt(now, this.lastDay)) return;
      this.lastDay = madridDay(now);
      this.sweep.run(mode, now).catch((error) => console.error('photo sweep failed', error));
    }, CHECK_EVERY_MS);
    this.timer.unref();
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }
}

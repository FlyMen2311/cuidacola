import { Logger, Module } from '@nestjs/common';
import { Mailer } from '../identity/application/mailer.port.js';
import { IdentityModule } from '../identity/identity.module.js';
import { DrizzleAccountStore } from './adapters/drizzle-account-store.js';
import { DrizzleProfileRepository } from './adapters/drizzle-profile-repository.js';
import { MyDataController } from './adapters/my-data.controller.js';
import { PhotosController } from './adapters/photos.controller.js';
import { ProfilesController } from './adapters/profiles.controller.js';
import { S3PhotoStorage } from './adapters/s3-photo-storage.js';
import { SharpImageProcessor } from './adapters/sharp-image-processor.js';
import { AccountStore } from './application/account-store.port.js';
import { ImageProcessor } from './application/image-processor.port.js';
import { MyData } from './application/my-data.js';
import { PhotoStorage } from './application/photo-storage.port.js';
import { Photos } from './application/photos.js';
import { ProfileRepository } from './application/profile-repository.port.js';
import { Profiles } from './application/profiles.js';

@Module({
  imports: [IdentityModule],
  controllers: [ProfilesController, PhotosController, MyDataController],
  providers: [
    { provide: AccountStore, useClass: DrizzleAccountStore },
    {
      provide: MyData,
      useFactory: (store: AccountStore, mailer: Mailer, photos: Photos) => {
        const logger = new Logger('MyData');
        return new MyData(store, mailer, photos, (message) => logger.error(message));
      },
      inject: [AccountStore, Mailer, Photos],
    },
    { provide: PhotoStorage, useClass: S3PhotoStorage },
    { provide: ImageProcessor, useClass: SharpImageProcessor },
    {
      provide: Photos,
      useFactory: (
        repository: ProfileRepository,
        storage: PhotoStorage,
        images: ImageProcessor,
      ) => {
        const logger = new Logger('Photos');
        return new Photos(repository, storage, images, (message) => logger.error(message));
      },
      inject: [ProfileRepository, PhotoStorage, ImageProcessor],
    },
    { provide: ProfileRepository, useClass: DrizzleProfileRepository },
    {
      provide: Profiles,
      useFactory: (repository: ProfileRepository) => new Profiles(repository),
      inject: [ProfileRepository],
    },
  ],
})
export class ProfilesModule {}

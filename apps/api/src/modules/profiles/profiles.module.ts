import { Logger, Module } from '@nestjs/common';
import { Mailer } from '../identity/application/mailer.port.js';
import { IdentityModule } from '../identity/identity.module.js';
import { PhotoLibrary } from '../media/application/photo-library.js';
import { MediaModule } from '../media/media.module.js';
import { DrizzleAccountStore } from './adapters/drizzle-account-store.js';
import { DrizzleProfileRepository } from './adapters/drizzle-profile-repository.js';
import { MyDataController } from './adapters/my-data.controller.js';
import { ProfilePhotoController } from './adapters/profile-photo.controller.js';
import { ProfilesController } from './adapters/profiles.controller.js';
import { AccountStore } from './application/account-store.port.js';
import { MyData } from './application/my-data.js';
import { Photos } from './application/photos.js';
import { ProfileRepository } from './application/profile-repository.port.js';
import { Profiles } from './application/profiles.js';

@Module({
  imports: [IdentityModule, MediaModule],
  controllers: [ProfilesController, ProfilePhotoController, MyDataController],
  providers: [
    { provide: AccountStore, useClass: DrizzleAccountStore },
    {
      provide: MyData,
      useFactory: (store: AccountStore, mailer: Mailer, photos: PhotoLibrary) => {
        const logger = new Logger('MyData');
        return new MyData(store, mailer, photos, (message) => logger.error(message));
      },
      inject: [AccountStore, Mailer, PhotoLibrary],
    },
    {
      provide: Photos,
      useFactory: (repository: ProfileRepository, library: PhotoLibrary) =>
        new Photos(repository, library),
      inject: [ProfileRepository, PhotoLibrary],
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

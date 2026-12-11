import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/identity.module.js';
import { PetRepository } from '../pets/application/pet-repository.port.js';
import { PetsModule } from '../pets/pets.module.js';
import { SitterRepository } from '../sitters/application/sitter-repository.port.js';
import { SittersModule } from '../sitters/sitters.module.js';
import { BookingsController } from './adapters/bookings.controller.js';
import { DrizzleBookingRepository } from './adapters/drizzle-booking-repository.js';
import { MailBookingNotifier } from './adapters/mail-booking-notifier.js';
import { BookingNotifier } from './application/booking-notifier.port.js';
import { BookingRepository } from './application/booking-repository.port.js';
import { Bookings } from './application/bookings.js';

@Module({
  imports: [IdentityModule, PetsModule, SittersModule],
  controllers: [BookingsController],
  providers: [
    { provide: BookingRepository, useClass: DrizzleBookingRepository },
    { provide: BookingNotifier, useClass: MailBookingNotifier },
    {
      provide: Bookings,
      useFactory: (
        repository: BookingRepository,
        sitters: SitterRepository,
        pets: PetRepository,
        notifier: BookingNotifier,
      ) => new Bookings(repository, sitters, pets, notifier),
      inject: [BookingRepository, SitterRepository, PetRepository, BookingNotifier],
    },
  ],
})
export class BookingsModule {}

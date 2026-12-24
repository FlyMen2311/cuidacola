import { Module, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { Blocks } from '../blocks/application/blocks.js';
import { BlocksModule } from '../blocks/blocks.module.js';
import { IdentityModule } from '../identity/identity.module.js';
import { PayoutReadiness } from '../payouts/application/payout-readiness.port.js';
import { PayoutsModule } from '../payouts/payouts.module.js';
import { PetRepository } from '../pets/application/pet-repository.port.js';
import { PetsModule } from '../pets/pets.module.js';
import { SitterRepository } from '../sitters/application/sitter-repository.port.js';
import { SittersModule } from '../sitters/sitters.module.js';
import { BookingBlockController } from './adapters/booking-block.controller.js';
import { BookingMailer } from './adapters/booking-mailer.js';
import { BookingsController } from './adapters/bookings.controller.js';
import { ChatController } from './adapters/chat.controller.js';
import { DrizzleBookingRepository } from './adapters/drizzle-booking-repository.js';
import { DrizzleChatRepository } from './adapters/drizzle-chat-repository.js';
import { MailBookingNotifier } from './adapters/mail-booking-notifier.js';
import { BookingNotifier } from './application/booking-notifier.port.js';
import { BookingRepository } from './application/booking-repository.port.js';
import { Bookings } from './application/bookings.js';
import { Chat } from './application/chat.js';
import { ChatRepository } from './application/chat-repository.port.js';

const EVERY_MS = 5 * 60_000;

@Module({
  imports: [IdentityModule, PetsModule, SittersModule, BlocksModule, PayoutsModule],
  controllers: [BookingsController, ChatController, BookingBlockController],
  exports: [BookingRepository, BookingNotifier, BookingMailer],
  providers: [
    { provide: BookingRepository, useClass: DrizzleBookingRepository },
    BookingMailer,
    { provide: BookingNotifier, useClass: MailBookingNotifier },
    { provide: ChatRepository, useClass: DrizzleChatRepository },
    {
      provide: Chat,
      useFactory: (bookings: BookingRepository, chat: ChatRepository, notifier: BookingNotifier) =>
        new Chat(bookings, chat, notifier),
      inject: [BookingRepository, ChatRepository, BookingNotifier],
    },
    {
      provide: Bookings,
      useFactory: (
        repository: BookingRepository,
        sitters: SitterRepository,
        pets: PetRepository,
        notifier: BookingNotifier,
        blocks: Blocks,
        payouts: PayoutReadiness,
      ) => new Bookings(repository, sitters, pets, notifier, blocks, payouts),
      inject: [
        BookingRepository,
        SitterRepository,
        PetRepository,
        BookingNotifier,
        Blocks,
        PayoutReadiness,
      ],
    },
  ],
})
export class BookingsModule implements OnModuleInit, OnModuleDestroy {
  private timer?: NodeJS.Timeout;

  constructor(private readonly bookings: Bookings) {}

  onModuleInit() {
    // Reminds and closes what went unpaid even when nobody opens the booking.
    this.timer = setInterval(() => {
      this.bookings.sweep().catch((error) => console.error('sweep failed', error));
    }, EVERY_MS);
    this.timer.unref();
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }
}

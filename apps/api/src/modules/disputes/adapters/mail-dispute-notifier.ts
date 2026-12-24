import { Injectable } from '@nestjs/common';
import { BookingMailer } from '../../bookings/adapters/booking-mailer.js';
import type { Booking } from '../../bookings/domain/booking.js';
import { type Decided, disputeMails } from '../application/dispute-mails.js';
import { DisputeNotifier } from '../application/dispute-notifier.port.js';

@Injectable()
export class MailDisputeNotifier extends DisputeNotifier {
  constructor(private readonly mailer: BookingMailer) {
    super();
  }

  opened(userId: string, booking: Booking, respondBy: Date): void {
    this.mailer.post(userId, booking, (about) => disputeMails.opened(about, respondBy));
  }

  responded(userId: string, booking: Booking): void {
    this.mailer.post(userId, booking, disputeMails.responded);
  }

  decided(userId: string, booking: Booking, decision: Decided): void {
    this.mailer.post(userId, booking, (about) => disputeMails.decided(about, decision));
  }

  reviewRequested(userId: string, booking: Booking): void {
    this.mailer.post(userId, booking, disputeMails.reviewRequested);
  }
}

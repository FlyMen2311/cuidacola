import { Injectable } from '@nestjs/common';
import { bookingMails } from '../application/booking-mails.js';
import { BookingNotifier } from '../application/booking-notifier.port.js';
import type { Booking } from '../domain/booking.js';
import { BookingMailer } from './booking-mailer.js';

@Injectable()
export class MailBookingNotifier extends BookingNotifier {
  constructor(private readonly mailer: BookingMailer) {
    super();
  }

  notify(userId: string, booking: Booking): void {
    this.mailer.post(userId, booking, bookingMails[booking.status]);
  }

  answerReminder(userId: string, booking: Booking): void {
    this.mailer.post(userId, booking, bookingMails.answerReminder);
  }

  unanswered(userId: string, booking: Booking): void {
    this.mailer.post(userId, booking, bookingMails.unanswered);
  }

  confirmed(userId: string, booking: Booking): void {
    this.mailer.post(userId, booking, bookingMails.confirmed);
  }

  payReminder(userId: string, booking: Booking): void {
    this.mailer.post(userId, booking, bookingMails.payReminder);
  }

  lapsed(userId: string, booking: Booking): void {
    this.mailer.post(userId, booking, bookingMails.lapsed);
  }

  careOver(userId: string, booking: Booking): void {
    this.mailer.post(userId, booking, bookingMails.careOver);
  }

  paidOut(userId: string, booking: Booking, paidOutCents: number): void {
    this.mailer.post(userId, booking, (about) => bookingMails.paidOut({ ...about, paidOutCents }));
  }

  replied(userId: string, booking: Booking): void {
    this.mailer.post(userId, booking, bookingMails.replied);
  }

  newMessage(userId: string, booking: Booking): void {
    this.mailer.post(userId, booking, bookingMails.newMessage);
  }
}

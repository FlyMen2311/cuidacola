import type { BookingRepository } from '../../bookings/application/booking-repository.port.js';
import type { Reason } from '../domain/report.js';
import type { ReportRepository } from './report-repository.port.js';

export type ReportRefusal = 'NOT_FOUND' | 'ALREADY_REPORTED';

/** A complaint about the other side of a booking. Only those who took part can make one. */
export class Reports {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly repository: ReportRepository,
  ) {}

  async file(
    userId: string,
    bookingId: string,
    said: { reason: Reason; details: string | null },
  ): Promise<ReportRefusal | null> {
    const booking = await this.bookings.find(userId, bookingId);
    if (!booking) return 'NOT_FOUND';
    const added = await this.repository.add({
      id: crypto.randomUUID(),
      bookingId,
      reporterId: userId,
      subjectId: userId === booking.ownerId ? booking.sitterId : booking.ownerId,
      reason: said.reason,
      details: said.details?.trim() || null,
    });
    return added === 'ADDED' ? null : added;
  }
}

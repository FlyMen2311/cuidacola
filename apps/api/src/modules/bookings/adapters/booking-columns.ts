import { booking } from '../../../database/schema.js';
import type { Service } from '../../sitters/domain/sitter-offer.js';
import type { BookedPet, Booking, Role, Status } from '../domain/booking.js';

export const toBooking = (row: typeof booking.$inferSelect): Booking => ({
  id: row.id,
  ownerId: row.ownerId,
  sitterId: row.sitterId,
  service: row.service as Service,
  from: row.fromDate,
  to: row.toDate,
  status: row.status as Status,
  acceptedAt: row.acceptedAt,
  pets: row.pets as BookedPet[],
  message: row.message,
  unitCents: row.unitCents,
  totalCents: row.totalCents,
  cancellation:
    row.cancelledBy && row.cancelledOn && row.refundCents !== null
      ? { by: row.cancelledBy as Role, on: row.cancelledOn, refundCents: row.refundCents }
      : null,
});

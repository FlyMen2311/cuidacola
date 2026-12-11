import { z } from 'zod';
import { photoPath } from '../../media/adapters/photo-path.js';
import { DOG_SIZES, PETS, SERVICES } from '../../sitters/domain/sitter-offer.js';
import type { Bookings } from '../application/bookings.js';
import { MAX_MESSAGE, STATUSES, shownStatus } from '../domain/booking.js';
import { today } from '../domain/dates.js';

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const bookingBody = z.strictObject({
  sitterId: z.string().min(1).max(100),
  service: z.enum(SERVICES),
  from: day,
  to: day,
  petIds: z.array(z.string().max(100)).min(1).max(10),
  message: z.string().max(MAX_MESSAGE).nullable(),
});

export const statusBody = z.strictObject({
  status: z.enum(['accepted', 'declined', 'cancelled']),
});

export const bookingResponse = z.object({
  id: z.string(),
  role: z.enum(['owner', 'sitter']),
  status: z.enum([...STATUSES, 'expired', 'completed']),
  /** What the person asking may do now. */
  choices: z.array(z.enum(STATUSES)),
  service: z.enum(SERVICES),
  from: day,
  to: day,
  message: z.string().nullable(),
  unitCents: z.number(),
  totalCents: z.number(),
  sitterId: z.string(),
  other: z.object({
    firstName: z.string(),
    lastInitial: z.string(),
    city: z.string(),
    photo: z.string().nullable(),
  }),
  pets: z.array(
    z.object({
      name: z.string(),
      species: z.enum(PETS),
      size: z.enum(DOG_SIZES).nullable(),
      birthYear: z.number().nullable(),
      notes: z.string().nullable(),
      photo: z.string().nullable(),
    }),
  ),
});

export const bookingListResponse = z.object({ bookings: z.array(bookingResponse) });

type Viewed = Awaited<ReturnType<Bookings['list']>>[number];

/** Built field by field: ids and surnames stay on the server. */
export const shownBooking = (one: Viewed): z.infer<typeof bookingResponse> => ({
  id: one.id,
  role: one.role,
  status: shownStatus(one, today()),
  choices: one.choices,
  service: one.service,
  from: one.from,
  to: one.to,
  message: one.message,
  unitCents: one.unitCents,
  totalCents: one.totalCents,
  sitterId: one.sitterId,
  other: {
    firstName: one.other.firstName,
    lastInitial: ([...one.other.lastName][0] ?? '').toLocaleUpperCase('es'),
    city: one.other.city,
    photo: one.other.photoKey && photoPath(one.other.photoKey),
  },
  pets: one.pets.map(({ id, ...booked }) => {
    const key = one.petPhotos[id];
    return { ...booked, photo: key ? photoPath(key) : null };
  }),
});

import { z } from 'zod';
import { photoPath } from '../../media/adapters/photo-path.js';
import { DOG_SIZES, PETS, SERVICES } from '../../sitters/domain/sitter-offer.js';
import type { Bookings } from '../application/bookings.js';
import { MAX_MESSAGE, payDeadline, STATUSES, shownStatus } from '../domain/booking.js';
import { type ChatMessage, MAX_CHAT_LENGTH } from '../domain/chat.js';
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
  /** What the person saw they would get back, when cancelling money already paid. */
  expectedRefundCents: z.number().int().min(0).optional(),
});

export const bookingResponse = z.object({
  id: z.string(),
  role: z.enum(['owner', 'sitter']),
  status: z.enum([...STATUSES, 'expired', 'completed', 'awaiting_payment']),
  /** What the person asking may do now. */
  choices: z.array(z.enum(STATUSES)),
  service: z.enum(SERVICES),
  from: day,
  to: day,
  message: z.string().nullable(),
  unitCents: z.number(),
  totalCents: z.number(),
  sitterId: z.string(),
  /** Up to when the owner can still pay (ISO time), only while the booking waits for payment. */
  payBy: z.string().nullable(),
  /** Who cancelled it, when it is. */
  cancelledBy: z.enum(['owner', 'sitter']).nullable(),
  unread: z.number(),
  /** The other side opened a dispute and whoever asks can still give their version. */
  disputeToAnswer: z.boolean(),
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
  cancelledBy: one.cancellation?.by ?? null,
  payBy:
    shownStatus(one, today()) === 'awaiting_payment'
      ? (payDeadline(one)?.toISOString() ?? null)
      : null,
  unitCents: one.unitCents,
  totalCents: one.totalCents,
  sitterId: one.sitterId,
  unread: one.unread,
  disputeToAnswer: one.disputeToAnswer,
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

export const chatBody = z.strictObject({ body: z.string().trim().min(1).max(MAX_CHAT_LENGTH) });
export const readBody = z.strictObject({ upTo: z.string().max(100) });

export const chatMessageResponse = z.object({
  id: z.string(),
  mine: z.boolean(),
  body: z.string(),
  sentAt: z.string(),
});

export const chatResponse = z.object({
  open: z.boolean(),
  messages: z.array(chatMessageResponse),
});

export const shownMessage = (userId: string, { id, senderId, body, sentAt }: ChatMessage) => ({
  id,
  mine: senderId === userId,
  body,
  sentAt: sentAt.toISOString(),
});

/** Who can cover a stay its sitter cancelled (spec 016). The same name and photo the search shows. */
export const substitutesResponse = z.object({
  /** The stay to ask for again with whoever is picked: what was booked, and for which animals. */
  stay: z.object({
    service: z.enum(SERVICES),
    from: day,
    to: day,
    petIds: z.array(z.string()),
  }),
  substitutes: z.array(
    z.object({
      sitterId: z.string(),
      firstName: z.string(),
      lastInitial: z.string(),
      city: z.string(),
      photo: z.string().nullable(),
      rating: z.object({ average: z.number(), count: z.number() }).nullable(),
      /** What the whole stay would cost with them. */
      totalCents: z.number(),
      /** That total less the cancelled one: positive when they cost more. */
      differenceCents: z.number(),
    }),
  ),
});

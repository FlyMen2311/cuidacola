import { z } from 'zod';
import { bookingResponse, chatMessageResponse } from '../../bookings/adapters/booking.schemas.js';
import { STATUSES } from '../../bookings/domain/booking.js';
import { petResponse } from '../../pets/adapters/pet.schemas.js';
import { offerResponse } from '../../sitters/adapters/sitter.schemas.js';
import { normalizePhone } from '../domain/profile.js';

const text = (max: number) => z.string().trim().min(1).max(max);

export const profileBody = z.strictObject({
  firstName: text(60),
  lastName: text(60),
  postalCode: z.string().regex(/^(0[1-9]|[1-4]\d|5[0-2])\d{3}$/, 'Spanish postal code'),
  city: text(80),
  // Empty means "no phone".
  phone: z
    .string()
    .max(30)
    .nullable()
    .transform((value, context) => {
      if (!value?.trim()) return null;
      const phone = normalizePhone(value);
      if (!phone) context.addIssue({ code: 'custom', message: 'Invalid phone number' });
      return phone;
    }),
});

export const sitterBody = z.strictObject({ enabled: z.boolean() });

export const profileResponse = z.object({
  firstName: z.string(),
  lastName: z.string(),
  postalCode: z.string(),
  city: z.string(),
  phone: z.string().nullable(),
  sitterEnabled: z.boolean(),
});

export const publicProfileResponse = z.object({
  id: z.string(),
  firstName: z.string(),
  lastInitial: z.string(),
  city: z.string(),
  photo: z.string().nullable(),
});

export const meResponse = z.object({
  account: z.object({ name: z.string(), email: z.string(), emailVerified: z.boolean() }),
  profile: profileResponse.nullable(),
  photo: z.string().nullable(),
  /** What others see of this profile. */
  preview: publicProfileResponse.nullable(),
});

const date = z.iso.datetime();

export const exportResponse = z.object({
  account: z.object({
    name: z.string(),
    email: z.string(),
    emailVerified: z.boolean(),
    createdAt: date,
    termsVersion: z.string(),
    termsAcceptedAt: date,
    adultConfirmedAt: date,
  }),
  profile: profileResponse.nullable(),
  photo: z.string().nullable(),
  sitterOffer: offerResponse.nullable(),
  pets: z.array(petResponse),
  reports: z.array(
    z.object({
      bookingId: z.string(),
      reason: z.string(),
      details: z.string().nullable(),
      createdAt: date,
    }),
  ),
  reviews: z.array(
    z.object({
      bookingId: z.string(),
      direction: z.string(),
      rating: z.number(),
      comment: z.string().nullable(),
      createdAt: date,
      written: z.boolean(),
    }),
  ),
  bookings: z.array(
    bookingResponse
      .pick({
        id: true,
        role: true,
        service: true,
        from: true,
        to: true,
        message: true,
        unitCents: true,
        totalCents: true,
      })
      .extend({
        status: z.enum(STATUSES),
        chat: z.array(chatMessageResponse),
        pets: z.array(bookingResponse.shape.pets.element.omit({ photo: true })),
      }),
  ),
  signInMethods: z.array(z.object({ provider: z.string(), createdAt: date })),
  sessions: z.array(
    z.object({
      ipAddress: z.string().nullable(),
      userAgent: z.string().nullable(),
      createdAt: date,
      expiresAt: date,
    }),
  ),
});

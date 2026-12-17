import { z } from 'zod';
import { bookingResponse, chatMessageResponse } from '../../bookings/adapters/booking.schemas.js';
import { STATUSES } from '../../bookings/domain/booking.js';
import { petResponse } from '../../pets/adapters/pet.schemas.js';
import { PROFILE_PARTS } from '../../profile-reports/domain/profile-report.js';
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
  account: z.object({
    name: z.string(),
    email: z.string(),
    emailVerified: z.boolean(),
    /** False for a new Google account until it accepts the terms and confirms its age. */
    consented: z.boolean(),
  }),
  profile: profileResponse.nullable(),
  photo: z.string().nullable(),
  /** What others see of this profile. */
  preview: publicProfileResponse.nullable(),
  /** What the team asks them to change in their profile as a sitter, until they do. */
  measure: z
    .object({
      hidden: z.array(z.enum(PROFILE_PARTS)),
      /** Their photo was removed and there is no other yet. */
      photo: z.boolean(),
      reasons: z.array(z.string()),
      /** Why photos of their gallery were removed. There is nothing to change: they close the notice. */
      gallery: z.array(z.string()),
    })
    .nullable(),
});

const date = z.iso.datetime();

/** The two statements a person makes before using the service, the same as in the sign-up form. */
export const consentBody = z.object({ acceptTerms: z.boolean(), isAdult: z.boolean() });

export const exportResponse = z.object({
  account: z.object({
    name: z.string(),
    email: z.string(),
    emailVerified: z.boolean(),
    createdAt: date,
    termsVersion: z.string().nullable(),
    termsAcceptedAt: date.nullable(),
    adultConfirmedAt: date.nullable(),
  }),
  profile: profileResponse.nullable(),
  photo: z.string().nullable(),
  gallery: z.array(
    z.object({ photo: z.string(), caption: z.string().nullable(), createdAt: date }),
  ),
  sitterOffer: offerResponse.nullable(),
  pets: z.array(petResponse),
  replyReports: z.array(
    z.object({
      replyId: z.string(),
      reason: z.string(),
      details: z.string().nullable(),
      createdAt: date,
    }),
  ),
  reviewReports: z.array(
    z.object({
      reviewId: z.string(),
      reason: z.string(),
      details: z.string().nullable(),
      createdAt: date,
    }),
  ),
  profileReports: z.array(
    z.object({
      sitterId: z.string(),
      reason: z.string(),
      details: z.string().nullable(),
      createdAt: date,
    }),
  ),
  measure: z
    .object({
      hiddenName: z.string().nullable(),
      hiddenDescription: z.string().nullable(),
      hiddenReason: z.string().nullable(),
      hiddenAt: date.nullable(),
      photoReason: z.string().nullable(),
      photoAt: date.nullable(),
      gallery: z.array(z.object({ reason: z.string(), removedAt: date })),
    })
    .nullable(),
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
      /** What the team did about it (spec 017). */
      commentHidden: z.boolean(),
      withdrawn: z.boolean(),
      createdAt: date,
      written: z.boolean(),
    }),
  ),
  replies: z.array(
    z.object({
      bookingId: z.string(),
      direction: z.string(),
      body: z.string(),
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

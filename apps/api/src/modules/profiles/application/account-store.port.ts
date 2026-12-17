import type { Booking } from '../../bookings/domain/booking.js';
import type { ChatMessage } from '../../bookings/domain/chat.js';
import type { Pet } from '../../pets/domain/pet.js';
import type { Profile } from '../domain/profile.js';

/** Everything kept about one person. Secrets (password hash, tokens) are not part of it. */
export interface PersonalData {
  account: {
    name: string;
    email: string;
    emailVerified: boolean;
    createdAt: Date;
    termsVersion: string | null;
    termsAcceptedAt: Date | null;
    adultConfirmedAt: Date | null;
  };
  profile: Omit<Profile, 'userId' | 'photoKey'> | null;
  photoKey: string | null;
  /** The photos of their home, in order. */
  gallery: { photoKey: string; caption: string | null; createdAt: Date }[];
  /** What they offer as a sitter, if anything. */
  sitterOffer: object | null;
  pets: Pet[];
  bookings: (Booking & { chat: ChatMessage[] })[];
  /** Complaints they have made. Those made about them are not shown. */
  reports: { bookingId: string; reason: string; details: string | null; createdAt: Date }[];
  /** What they reported about answers to reviews. */
  replyReports: { replyId: string; reason: string; details: string | null; createdAt: Date }[];
  /** What they reported about reviews. */
  reviewReports: { reviewId: string; reason: string; details: string | null; createdAt: Date }[];
  /** What they reported about profiles of sitters. */
  profileReports: { sitterId: string; reason: string; details: string | null; createdAt: Date }[];
  /** What the team did about their own profile and is still in force. */
  measure: {
    hiddenName: string | null;
    hiddenDescription: string | null;
    hiddenReason: string | null;
    hiddenAt: Date | null;
    photoReason: string | null;
    photoAt: Date | null;
    /** Why photos of their gallery were removed, which they cannot upload again. */
    gallery: { reason: string; removedAt: Date }[];
  } | null;
  /** Those they wrote, and those about them that may be seen already. */
  reviews: {
    bookingId: string;
    direction: string;
    rating: number;
    comment: string | null;
    commentHidden: boolean;
    withdrawn: boolean;
    createdAt: Date;
    written: boolean;
  }[];
  /** The answers they wrote, and those to their reviews that may be seen. */
  replies: {
    bookingId: string;
    direction: string;
    body: string;
    createdAt: Date;
    written: boolean;
  }[];
  signInMethods: { provider: string; createdAt: Date }[];
  sessions: {
    ipAddress: string | null;
    userAgent: string | null;
    createdAt: Date;
    expiresAt: Date;
  }[];
}

export abstract class AccountStore {
  abstract exists(userId: string): Promise<boolean>;
  abstract read(userId: string): Promise<PersonalData | null>;
  /**
   * Whether money of one of their bookings is still held, with or without a dispute: erasing the
   * account would take the payment and the dispute with it, and the money with nobody to give it to.
   */
  /** Writes that they accepted the terms and confirmed their age, now. */
  abstract recordConsent(userId: string, termsVersion: string, at: Date): Promise<void>;
  abstract holdsMoney(userId: string): Promise<boolean>;
  /** A request still waiting or a booking still to happen: the other person is counting on it. */
  abstract hasOpenBooking(userId: string): Promise<boolean>;
  /** Removes the account and everything that hangs from it, and says which files it had. */
  abstract erase(userId: string): Promise<{ photoKeys: (string | null)[] }>;
}

import { z } from 'zod';
import { galleryPhotoResponse } from '../../gallery/adapters/gallery.schemas.js';
import { MAX_GALLERY_PHOTOS } from '../../gallery/domain/gallery.js';
import { reportedBy } from '../../reports/adapters/text-report.schemas.js';
import {
  PROFILE_OUTCOMES,
  PROFILE_PARTS,
  PROFILE_REPORT_REASONS,
} from '../domain/profile-report.js';

export const profileReportBody = z.strictObject({
  reason: z.enum(PROFILE_REPORT_REASONS),
  ...reportedBy,
});

const outcome = z.enum(PROFILE_OUTCOMES);
const part = z.enum(PROFILE_PARTS);

const listed = {
  sitterId: z.string(),
  firstName: z.string(),
  lastInitial: z.string(),
  photo: z.string().nullable(),
};
const measure = {
  /** What is hidden and not corrected yet. */
  hidden: z.array(part),
  /** A photo was removed, and that same one is not accepted again. */
  photoRemoved: z.boolean(),
  /** The same with one photo of the gallery, or more. */
  galleryRemoved: z.boolean(),
};

export const profileQueueResponse = z.object({
  open: z.array(
    z.object({
      ...listed,
      reports: z.number(),
      /** When the oldest open report was made, and whether it has waited longer than we promise. */
      since: z.string(),
      overdue: z.boolean(),
    }),
  ),
  measured: z.array(
    z.object({
      ...listed,
      ...measure,
      /** Because of their profile. */
      suspended: z.boolean(),
      /** They have changed all they were asked to. */
      corrected: z.boolean(),
      measuredAt: z.string(),
    }),
  ),
});

const shown = {
  firstName: z.string(),
  lastInitial: z.string(),
  city: z.string(),
  description: z.string(),
};

export const profileFileResponse = z.object({
  now: z.object({
    ...shown,
    photo: z.string().nullable(),
    gallery: z.array(galleryPhotoResponse),
  }),
  /** To send back with the decision: it is refused if the profile changed meanwhile. */
  version: z.string(),
  /** Whether anyone can see it now. */
  visible: z.boolean(),
  measure: z.object(measure),
  /** The one in force, whatever it was for. It is lifted as any other. */
  suspension: z.object({ id: z.string(), until: z.string().nullable() }).nullable(),
  /** What it showed when it was reported. */
  copies: z.array(
    z.object({
      id: z.string(),
      ...shown,
      hasPhoto: z.boolean(),
      /**
       * Each picture is asked for apart, with its position. `id` is that of the same photo in `now`, or
       * null when it is not there any more.
       */
      gallery: z.array(
        z.object({
          position: z.number(),
          caption: z.string().nullable(),
          id: z.string().nullable(),
        }),
      ),
      createdAt: z.string(),
    }),
  ),
  reports: z.array(
    z.object({
      reason: z.string(),
      details: z.string().nullable(),
      withAccount: z.boolean(),
      open: z.boolean(),
      copyId: z.string().nullable(),
      createdAt: z.string(),
    }),
  ),
  decisions: z.array(
    z.object({ outcome, reason: z.string(), decidedAt: z.string(), byMe: z.boolean() }),
  ),
  /** What the person looking may decide now. */
  options: z.array(outcome),
  /** There is something to decide, but another administrator has to. */
  conflict: z.boolean(),
});

export const profileDecisionBody = z.strictObject({
  /** One, or any of removing the photo, removing photos of the gallery and hiding the profile at once. */
  outcomes: z.array(outcome).min(1).max(3),
  /** Only to hide it: what is wrong with it. */
  hide: z.array(part).max(2).optional(),
  /** Only to remove photos of the gallery: which ones. */
  photos: z.array(z.string().max(100)).max(MAX_GALLERY_PHOTOS).optional(),
  reason: z.string().max(2000),
  version: z.string().max(100),
  /** Only to suspend; leave it out to suspend until it is lifted. */
  until: z.iso.datetime().nullable().optional(),
});

import { z } from 'zod';
import { MAX_REPORT_DETAILS } from '../domain/text-report.js';

/** What every report of a published text carries, besides its reason. */
export const reportedBy = {
  details: z.string().trim().max(MAX_REPORT_DETAILS).nullable().optional(),
  /** Needed only without a session; with one, they are not looked at. */
  name: z.string().trim().min(1).max(100).optional(),
  email: z.email().max(254).optional(),
};

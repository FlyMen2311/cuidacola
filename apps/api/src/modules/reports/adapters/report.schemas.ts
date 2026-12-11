import { z } from 'zod';
import { MAX_DETAILS, REASONS } from '../domain/report.js';

export const reportBody = z.strictObject({
  reason: z.enum(REASONS),
  details: z.string().trim().max(MAX_DETAILS).nullable(),
});

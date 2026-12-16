import { z } from 'zod';
import { reportedBy } from '../../reports/adapters/text-report.schemas.js';
import { PROFILE_REPORT_REASONS } from '../domain/profile-report.js';

export const profileReportBody = z.strictObject({
  reason: z.enum(PROFILE_REPORT_REASONS),
  ...reportedBy,
});

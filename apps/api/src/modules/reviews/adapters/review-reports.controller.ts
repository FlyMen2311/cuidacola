import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  StandardSchemaValidationPipe,
  UseGuards,
} from '@nestjs/common';
import { ApiNoContentResponse } from '@nestjs/swagger';
import type { z } from 'zod';
import { RateLimited } from '../../../rate-limit/rate-limit.guard.js';
import {
  CurrentUser,
  OptionalSessionGuard,
  type SessionUser,
} from '../../identity/adapters/session.guard.js';
import { refuseReport, reporterOf } from '../../reports/adapters/report-requests.js';
import { ReviewReports } from '../application/review-reports.js';
import { reviewReportBody } from './review.schemas.js';

const validate = new StandardSchemaValidationPipe({
  errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
});

@Controller('reviews')
export class ReviewReportsController {
  constructor(private readonly reports: ReviewReports) {}

  /** Anyone who can read it may report it, except its author; without an account, leaving a name and an email. */
  @Post(':id/reports')
  @RateLimited(5)
  @UseGuards(OptionalSessionGuard)
  @HttpCode(204)
  @ApiNoContentResponse()
  async reportReview(
    @CurrentUser() user: SessionUser | undefined,
    @Param('id') id: string,
    @Body({ schema: reviewReportBody, pipes: [validate] }) body: z.output<typeof reviewReportBody>,
  ): Promise<void> {
    const { reason, details = null } = body;
    refuseReport(await this.reports.file(reporterOf(user, body), id, { reason, details }));
  }
}

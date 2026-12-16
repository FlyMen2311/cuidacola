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
import { ReplyReports } from '../application/reply-reports.js';
import { replyReportBody } from './review.schemas.js';

const validate = new StandardSchemaValidationPipe({
  errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
});

@Controller('review-replies')
export class ReplyReportsController {
  constructor(private readonly reports: ReplyReports) {}

  /** Anyone who can read the answer may report it; without an account, leaving a name and an email. */
  @Post(':id/reports')
  @RateLimited(5)
  @UseGuards(OptionalSessionGuard)
  @HttpCode(204)
  @ApiNoContentResponse()
  async reportReply(
    @CurrentUser() user: SessionUser | undefined,
    @Param('id') id: string,
    @Body({ schema: replyReportBody, pipes: [validate] }) body: z.output<typeof replyReportBody>,
  ): Promise<void> {
    const { reason, details = null } = body;
    refuseReport(await this.reports.file(reporterOf(user, body), id, { reason, details }));
  }
}

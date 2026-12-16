import {
  Body,
  ConflictException,
  Controller,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Post,
  StandardSchemaValidationPipe,
  UnprocessableEntityException,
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
    const { name, email, reason, details = null } = body;
    if (!user && !(name && email)) throw new UnprocessableEntityException('CONTACT_REQUIRED');
    const reporter = user
      ? { userId: user.id, email: user.email }
      : { name: name ?? '', email: email ?? '' };
    const refusal = await this.reports.file(reporter, id, { reason, details });
    if (!refusal) return;
    if (refusal === 'NOT_FOUND') throw new NotFoundException(refusal);
    if (refusal === 'DETAILS_REQUIRED') throw new UnprocessableEntityException(refusal);
    throw new ConflictException(refusal);
  }
}

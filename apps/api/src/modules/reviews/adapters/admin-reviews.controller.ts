import {
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Put,
  StandardSchemaValidationPipe,
  UnprocessableEntityException,
  UseGuards,
} from '@nestjs/common';
import { ApiCookieAuth, ApiNoContentResponse, ApiOkResponse } from '@nestjs/swagger';
import type { z } from 'zod';
import { AdminGuard } from '../../admin/adapters/admin.guard.js';
import {
  CurrentUser,
  SessionGuard,
  type SessionUser,
} from '../../identity/adapters/session.guard.js';
import { ReviewReports } from '../application/review-reports.js';
import { reviewDecisionBody, reviewFileResponse, reviewQueueResponse } from './review.schemas.js';

const validate = new StandardSchemaValidationPipe({
  errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
});

/** What administrators do with the reviews people report (spec 017). */
@Controller('admin')
@UseGuards(SessionGuard, AdminGuard)
@ApiCookieAuth()
export class AdminReviewsController {
  constructor(private readonly reports: ReviewReports) {}

  @Get('review-reports')
  @ApiOkResponse({ standardSchema: reviewQueueResponse })
  async adminReviews(): Promise<z.infer<typeof reviewQueueResponse>> {
    const { open, measured } = await this.reports.queue();
    return {
      open: open.map((one) => ({ ...one, since: one.since.toISOString() })),
      measured: measured.map((one) => ({ ...one, measuredAt: one.measuredAt.toISOString() })),
    };
  }

  @Get('review-reports/:reviewId')
  @ApiOkResponse({ standardSchema: reviewFileResponse })
  async adminReview(
    @CurrentUser() user: SessionUser,
    @Param('reviewId') reviewId: string,
  ): Promise<z.infer<typeof reviewFileResponse>> {
    const file = await this.reports.reviewFile(user.id, reviewId);
    if (!file) throw new NotFoundException('NOT_FOUND');
    return {
      ...file,
      review: { ...file.review, writtenAt: file.review.writtenAt.toISOString() },
      reports: file.reports.map((one) => ({ ...one, createdAt: one.createdAt.toISOString() })),
      decisions: file.decisions.map((one) => ({ ...one, decidedAt: one.decidedAt.toISOString() })),
    };
  }

  /** Keeps a review, hides its comment, withdraws it or undoes that, with a reason kept for good. */
  @Put('reviews/:id/decision')
  @HttpCode(204)
  @ApiNoContentResponse()
  async decideReview(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body({ schema: reviewDecisionBody, pipes: [validate] })
    body: z.output<typeof reviewDecisionBody>,
  ): Promise<void> {
    const refusal = await this.reports.decide({
      outcome: body.outcome,
      reason: body.reason,
      cause: body.cause ?? null,
      reviewId: id,
      adminId: user.id,
    });
    if (!refusal) return;
    if (refusal === 'NOT_FOUND') throw new NotFoundException(refusal);
    if (refusal === 'REASON_TOO_SHORT' || refusal === 'CAUSE_REQUIRED') {
      throw new UnprocessableEntityException(refusal);
    }
    if (refusal === 'CONFLICT_OF_INTEREST') throw new ForbiddenException(refusal);
    throw new ConflictException(refusal);
  }
}

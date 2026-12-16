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
import { ReplyReports } from '../application/reply-reports.js';
import { replyDecisionBody, replyFileResponse, replyQueueResponse } from './review.schemas.js';

const validate = new StandardSchemaValidationPipe({
  errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
});

/** What administrators do with the answers people report (spec 016, amendment A). */
@Controller('admin')
@UseGuards(SessionGuard, AdminGuard)
@ApiCookieAuth()
export class AdminRepliesController {
  constructor(private readonly reports: ReplyReports) {}

  @Get('reply-reports')
  @ApiOkResponse({ standardSchema: replyQueueResponse })
  async adminReplies(): Promise<z.infer<typeof replyQueueResponse>> {
    const { open, hidden } = await this.reports.queue();
    return {
      open: open.map((one) => ({ ...one, since: one.since.toISOString() })),
      hidden: hidden.map((one) => ({ ...one, hiddenAt: one.hiddenAt.toISOString() })),
    };
  }

  @Get('reply-reports/:replyId')
  @ApiOkResponse({ standardSchema: replyFileResponse })
  async adminReply(
    @CurrentUser() user: SessionUser,
    @Param('replyId') replyId: string,
  ): Promise<z.infer<typeof replyFileResponse>> {
    const file = await this.reports.replyFile(user.id, replyId);
    if (!file) throw new NotFoundException('NOT_FOUND');
    return {
      ...file,
      reply: { ...file.reply, writtenAt: file.reply.writtenAt.toISOString() },
      reports: file.reports.map((one) => ({ ...one, createdAt: one.createdAt.toISOString() })),
      decisions: file.decisions.map((one) => ({ ...one, decidedAt: one.decidedAt.toISOString() })),
    };
  }

  /** Hides, keeps or shows again an answer, with a reason that is kept for good. */
  @Put('review-replies/:id/decision')
  @HttpCode(204)
  @ApiNoContentResponse()
  async decideReply(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body({ schema: replyDecisionBody, pipes: [validate] })
    body: z.output<typeof replyDecisionBody>,
  ): Promise<void> {
    const refusal = await this.reports.decide({ replyId: id, adminId: user.id, ...body });
    if (!refusal) return;
    if (refusal === 'NOT_FOUND') throw new NotFoundException(refusal);
    if (refusal === 'REASON_TOO_SHORT') throw new UnprocessableEntityException(refusal);
    if (refusal === 'CONFLICT_OF_INTEREST') throw new ForbiddenException(refusal);
    throw new ConflictException(refusal);
  }
}

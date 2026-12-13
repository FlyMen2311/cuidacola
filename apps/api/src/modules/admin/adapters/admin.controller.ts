import {
  Body,
  ConflictException,
  Controller,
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
import {
  ApiCookieAuth,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
} from '@nestjs/swagger';
import { z } from 'zod';
import {
  decisionBody,
  fileResponse,
  queueResponse,
} from '../../disputes/adapters/dispute.schemas.js';
import { EvidenceLinks } from '../../disputes/adapters/evidence-links.js';
import { Disputes } from '../../disputes/application/disputes.js';
import {
  CurrentUser,
  SessionGuard,
  type SessionUser,
} from '../../identity/adapters/session.guard.js';
import { Reviews } from '../../reviews/application/reviews.js';
import { DIRECTIONS } from '../../reviews/domain/review.js';
import { AdminGuard } from './admin.guard.js';

const adminSessionResponse = z.object({ admin: z.literal(true) });

const validate = new StandardSchemaValidationPipe({
  errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
});

@Controller('admin')
@UseGuards(SessionGuard, AdminGuard)
@ApiCookieAuth()
export class AdminController {
  constructor(
    private readonly disputes: Disputes,
    private readonly links: EvidenceLinks,
    private readonly reviews: Reviews,
  ) {}

  /** Whether this person may use the panel now: the screen asks before showing anything. */
  @Get('session')
  @ApiOkResponse({ standardSchema: adminSessionResponse })
  @ApiNotFoundResponse({ description: 'Not an administrator' })
  adminSession(): z.infer<typeof adminSessionResponse> {
    return { admin: true };
  }

  /** The open disputes, the one that has waited longest first. */
  @Get('disputes')
  @ApiOkResponse({ standardSchema: queueResponse })
  async adminDisputes(): Promise<z.infer<typeof queueResponse>> {
    const queue = await this.disputes.queue();
    return {
      disputes: queue.map((one) => ({
        ...one,
        openedAt: one.openedAt.toISOString(),
        respondBy: one.respondBy.toISOString(),
      })),
    };
  }

  /** The booking, the chat, the money, the reports and the two versions, to decide with all of it. */
  @Get('disputes/:id')
  @ApiOkResponse({ standardSchema: fileResponse })
  async adminDispute(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
  ): Promise<z.infer<typeof fileResponse>> {
    const file = await this.disputes.file(id);
    if (!file) throw new NotFoundException('NOT_FOUND');
    return {
      dispute: {
        openedBy: file.dispute.openedBy,
        reason: file.dispute.reason,
        description: file.dispute.description,
        status: file.dispute.status,
        openedAt: file.dispute.openedAt.toISOString(),
        respondBy: file.dispute.respondBy.toISOString(),
        response: file.dispute.response,
      },
      booking: file.booking,
      payment: file.payment,
      chat: file.chat.map((one) => ({ ...one, sentAt: one.sentAt.toISOString() })),
      reports: file.reports,
      photos: file.photos.map((one) => ({
        id: one.id,
        from: one.side,
        url: this.links.path(id, one.id),
      })),
      decisions: file.decisions.map((one) => ({
        round: one.round,
        byMe: one.decidedBy === user.id,
        outcome: one.outcome,
        refundCents: one.refundCents,
        amountCents: one.amountCents,
        reason: one.reason,
        decidedAt: one.decidedAt.toISOString(),
      })),
    };
  }

  /** Decides who gets the money, with a reason that is kept for good. */
  @Put('disputes/:id/decision')
  @HttpCode(204)
  @ApiNoContentResponse()
  async decideDispute(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body({ schema: decisionBody, pipes: [validate] }) body: z.output<typeof decisionBody>,
  ): Promise<void> {
    const refusal = await this.disputes.decide(user.id, id, body);
    if (refusal === 'NOT_FOUND') throw new NotFoundException(refusal);
    if (refusal === 'REASON_TOO_SHORT' || refusal === 'BAD_AMOUNT') {
      throw new UnprocessableEntityException(refusal);
    }
    if (refusal) throw new ConflictException(refusal);
  }

  /** Hides the answer to a review after a report. The review and its rating stay. */
  @Put('bookings/:id/reviews/:direction/reply/hidden')
  @HttpCode(204)
  @ApiNoContentResponse()
  async hideReply(@Param('id') id: string, @Param('direction') direction: string): Promise<void> {
    const side = DIRECTIONS.find((one) => one === direction);
    if (!side) throw new UnprocessableEntityException('DIRECTION');
    if (!(await this.reviews.hideReply(id, side))) throw new NotFoundException('NOT_FOUND');
  }
}

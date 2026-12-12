import {
  Body,
  ConflictException,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Post,
  Put,
  StandardSchemaValidationPipe,
  UseGuards,
} from '@nestjs/common';
import { ApiCookieAuth, ApiNoContentResponse, ApiOkResponse } from '@nestjs/swagger';
import type { z } from 'zod';
import {
  CurrentUser,
  SessionGuard,
  type SessionUser,
} from '../../identity/adapters/session.guard.js';
import { Disputes } from '../application/disputes.js';
import { disputeResponse, openBody, responseBody } from './dispute.schemas.js';

const validate = new StandardSchemaValidationPipe({
  errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
});

@Controller('me/bookings/:id/dispute')
@UseGuards(SessionGuard)
@ApiCookieAuth()
export class DisputesController {
  constructor(private readonly disputes: Disputes) {}

  @Get()
  @ApiOkResponse({ standardSchema: disputeResponse })
  async bookingDispute(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
  ): Promise<z.infer<typeof disputeResponse>> {
    const found = await this.disputes.state(user.id, id);
    if (!found) throw new NotFoundException('NOT_FOUND');
    const { dispute } = found;
    return {
      canOpen: found.canOpen,
      canRespond: found.canRespond,
      canRequestReview: found.canRequestReview,
      reviewUntil: found.reviewUntil?.toISOString() ?? null,
      decision: found.decision && {
        round: found.decision.round,
        outcome: found.decision.outcome,
        refundCents: found.decision.refundCents,
        reason: found.decision.reason,
        decidedAt: found.decision.decidedAt.toISOString(),
      },
      dispute: dispute && {
        byMe: dispute.openedBy === found.role,
        reason: dispute.reason,
        description: dispute.description,
        status: dispute.status,
        openedAt: dispute.openedAt.toISOString(),
        respondBy: dispute.respondBy.toISOString(),
        response: dispute.response,
      },
    };
  }

  @Post()
  @HttpCode(204)
  @ApiNoContentResponse()
  async openDispute(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body({ schema: openBody, pipes: [validate] }) body: z.output<typeof openBody>,
  ): Promise<void> {
    const refusal = await this.disputes.open(user.id, id, body);
    if (refusal === 'NOT_FOUND') throw new NotFoundException(refusal);
    if (refusal) throw new ConflictException(refusal);
  }

  @Put('response')
  @HttpCode(204)
  @ApiNoContentResponse()
  async respondToDispute(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body({ schema: responseBody, pipes: [validate] }) body: z.output<typeof responseBody>,
  ): Promise<void> {
    const refusal = await this.disputes.respond(user.id, id, body.description);
    if (refusal === 'NOT_FOUND') throw new NotFoundException(refusal);
    if (refusal) throw new ConflictException(refusal);
  }

  @Put('review')
  @HttpCode(204)
  @ApiNoContentResponse()
  async requestReview(@CurrentUser() user: SessionUser, @Param('id') id: string): Promise<void> {
    const refusal = await this.disputes.requestReview(user.id, id);
    if (refusal === 'NOT_FOUND') throw new NotFoundException(refusal);
    if (refusal) throw new ConflictException(refusal);
  }
}

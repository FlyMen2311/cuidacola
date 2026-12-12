import {
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Post,
  Put,
  StandardSchemaValidationPipe,
  UnprocessableEntityException,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBody,
  ApiConsumes,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
} from '@nestjs/swagger';
import type { z } from 'zod';
import { RateLimited } from '../../../rate-limit/rate-limit.guard.js';
import {
  CurrentUser,
  SessionGuard,
  type SessionUser,
} from '../../identity/adapters/session.guard.js';
import { binary } from '../../media/adapters/photo-path.js';
import { PHOTO_TYPES } from '../../media/domain/photo.js';
import { DisputeEvidence } from '../application/dispute-evidence.js';
import { Disputes } from '../application/disputes.js';
import { MAX_EVIDENCE_PER_SIDE } from '../domain/evidence.js';
import {
  disputeResponse,
  evidenceAddedResponse,
  openBody,
  responseBody,
} from './dispute.schemas.js';
import { EvidenceLinks } from './evidence-links.js';

const validate = new StandardSchemaValidationPipe({
  errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
});

@Controller('me/bookings/:id/dispute')
@UseGuards(SessionGuard)
@ApiCookieAuth()
export class DisputesController {
  constructor(
    private readonly disputes: Disputes,
    private readonly evidence: DisputeEvidence,
    private readonly links: EvidenceLinks,
  ) {}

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
      canChangeEvidence: found.canChangeEvidence,
      photoLimit: MAX_EVIDENCE_PER_SIDE,
      photos: found.photos.map((one) => ({
        id: one.id,
        byMe: one.side === found.role,
        url: this.links.path(id, one.id),
      })),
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

  // The body is the picture itself, as with the profile photo.
  @RateLimited(20)
  @Post('photos')
  @ApiConsumes(...PHOTO_TYPES)
  @ApiBody({ schema: binary })
  @ApiCreatedResponse({ standardSchema: evidenceAddedResponse })
  async addEvidence(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<z.infer<typeof evidenceAddedResponse>> {
    if (!Buffer.isBuffer(body)) throw new UnprocessableEntityException('NOT_AN_IMAGE');
    const added = await this.evidence.add(user.id, id, body);
    if (added === 'NOT_FOUND') throw new NotFoundException(added);
    if (added === 'NOT_AN_IMAGE') throw new UnprocessableEntityException(added);
    if (typeof added === 'string') throw new ConflictException(added);
    return { id: added.id, url: this.links.path(id, added.id) };
  }

  @Delete('photos/:photoId')
  @HttpCode(204)
  @ApiNoContentResponse()
  async removeEvidence(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('photoId') photoId: string,
  ): Promise<void> {
    const refusal = await this.evidence.remove(user.id, id, photoId);
    if (refusal) throw new NotFoundException(refusal);
  }
}

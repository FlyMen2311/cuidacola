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
import { ApiCookieAuth, ApiNoContentResponse, ApiOkResponse } from '@nestjs/swagger';
import type { z } from 'zod';
import { AdminGuard } from '../../admin/adapters/admin.guard.js';
import {
  CurrentUser,
  SessionGuard,
  type SessionUser,
} from '../../identity/adapters/session.guard.js';
import { Moderation } from '../application/moderation.js';
import {
  appealDecisionBody,
  appealFileResponse,
  appealQueueResponse,
  liftBody,
  reportFileResponse,
  reportQueueResponse,
  sanctionBody,
} from './moderation.schemas.js';

const validate = new StandardSchemaValidationPipe({
  errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
});

@Controller('admin')
@UseGuards(SessionGuard, AdminGuard)
@ApiCookieAuth()
export class ModerationController {
  constructor(private readonly moderation: Moderation) {}

  /** The open reports; those about someone several people have reported come first. */
  @Get('reports')
  @ApiOkResponse({ standardSchema: reportQueueResponse })
  async adminReports(): Promise<z.infer<typeof reportQueueResponse>> {
    const queue = await this.moderation.queue();
    return { reports: queue.map((one) => ({ ...one, createdAt: one.createdAt.toISOString() })) };
  }

  @Get('reports/:id')
  @ApiOkResponse({ standardSchema: reportFileResponse })
  async adminReport(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
  ): Promise<z.infer<typeof reportFileResponse>> {
    const file = await this.moderation.file(id);
    if (!file) throw new NotFoundException('NOT_FOUND');
    return {
      report: { ...file.report, createdAt: file.report.createdAt.toISOString() },
      booking: file.booking,
      chat: file.chat.map((one) => ({ ...one, sentAt: one.sentAt.toISOString() })),
      reporters: file.reporters,
      decisions: file.decisions.map(({ decidedBy, ...one }) => ({
        ...one,
        byMe: decidedBy === user.id,
        suspendedUntil: one.suspendedUntil?.toISOString() ?? null,
        decidedAt: one.decidedAt.toISOString(),
      })),
      suspension: file.suspension && {
        id: file.suspension.id,
        until: file.suspension.until?.toISOString() ?? null,
      },
    };
  }

  /** Decides about a report with a reason that is kept for good. */
  @Put('reports/:id/decision')
  @HttpCode(204)
  @ApiNoContentResponse()
  async decideReport(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body({ schema: sanctionBody, pipes: [validate] }) body: z.output<typeof sanctionBody>,
  ): Promise<void> {
    const refusal = await this.moderation.decide(user.id, id, {
      outcome: body.outcome,
      reason: body.reason,
      until: body.until ? new Date(body.until) : null,
    });
    if (refusal === 'NOT_FOUND') throw new NotFoundException(refusal);
    if (refusal === 'REASON_TOO_SHORT' || refusal === 'BAD_DATE') {
      throw new UnprocessableEntityException(refusal);
    }
    if (refusal) throw new ConflictException(refusal);
  }

  @Put('suspensions/:id/lift')
  @HttpCode(204)
  @ApiNoContentResponse()
  async liftSuspension(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body({ schema: liftBody, pipes: [validate] }) body: z.output<typeof liftBody>,
  ): Promise<void> {
    const refusal = await this.moderation.lift(user.id, id, body.reason);
    if (refusal === 'REASON_TOO_SHORT') throw new UnprocessableEntityException(refusal);
    if (refusal) throw new NotFoundException(refusal);
  }

  /** The open appeals of suspended people, the oldest first. */
  @Get('appeals')
  @ApiOkResponse({ standardSchema: appealQueueResponse })
  async adminAppeals(): Promise<z.infer<typeof appealQueueResponse>> {
    const queue = await this.moderation.appealQueue();
    return { appeals: queue.map((one) => ({ ...one, createdAt: one.createdAt.toISOString() })) };
  }

  @Get('appeals/:id')
  @ApiOkResponse({ standardSchema: appealFileResponse })
  async adminAppeal(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
  ): Promise<z.infer<typeof appealFileResponse>> {
    const file = await this.moderation.appealFile(id, user.id);
    if (!file) throw new NotFoundException('NOT_FOUND');
    return {
      ...file,
      createdAt: file.createdAt.toISOString(),
      until: file.until?.toISOString() ?? null,
      decision: file.decision && {
        ...file.decision,
        decidedAt: file.decision.decidedAt.toISOString(),
      },
    };
  }

  /** Final: another administrator than the one who suspended, with a reason that is kept for good. */
  @Put('appeals/:id/decision')
  @HttpCode(204)
  @ApiNoContentResponse()
  async decideAppeal(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body({ schema: appealDecisionBody, pipes: [validate] })
    body: z.output<typeof appealDecisionBody>,
  ): Promise<void> {
    const refusal = await this.moderation.decideAppeal(user.id, id, body.outcome, body.reason);
    if (!refusal) return;
    if (refusal === 'NOT_FOUND') throw new NotFoundException(refusal);
    if (refusal === 'REASON_TOO_SHORT') throw new UnprocessableEntityException(refusal);
    throw new ConflictException(refusal);
  }
}

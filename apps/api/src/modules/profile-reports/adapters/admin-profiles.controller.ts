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
  Res,
  StandardSchemaValidationPipe,
  StreamableFile,
  UnprocessableEntityException,
  UseGuards,
} from '@nestjs/common';
import { ApiCookieAuth, ApiNoContentResponse, ApiOkResponse, ApiProduces } from '@nestjs/swagger';
import type { FastifyReply } from 'fastify';
import type { z } from 'zod';
import { AdminGuard } from '../../admin/adapters/admin.guard.js';
import {
  CurrentUser,
  SessionGuard,
  type SessionUser,
} from '../../identity/adapters/session.guard.js';
import { photoPath } from '../../media/adapters/photo-path.js';
import { ProfileReports } from '../application/profile-reports.js';
import {
  profileDecisionBody,
  profileFileResponse,
  profileQueueResponse,
} from './profile-report.schemas.js';

const validate = new StandardSchemaValidationPipe({
  errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
});

const withPhoto = <T extends { photoKey: string | null }>({ photoKey, ...rest }: T) => ({
  ...rest,
  photo: photoKey && photoPath(photoKey),
});

/** What administrators do with the profiles people report (spec 018). */
@Controller('admin')
@UseGuards(SessionGuard, AdminGuard)
@ApiCookieAuth()
export class AdminProfilesController {
  constructor(private readonly reports: ProfileReports) {}

  @Get('profile-reports')
  @ApiOkResponse({ standardSchema: profileQueueResponse })
  async adminProfiles(): Promise<z.infer<typeof profileQueueResponse>> {
    const { open, measured } = await this.reports.queue();
    return {
      open: open.map((one) => ({ ...withPhoto(one), since: one.since.toISOString() })),
      measured: measured.map((one) => ({
        ...withPhoto(one),
        measuredAt: one.measuredAt.toISOString(),
      })),
    };
  }

  @Get('profile-reports/:sitterId')
  @ApiOkResponse({ standardSchema: profileFileResponse })
  async adminProfile(
    @CurrentUser() user: SessionUser,
    @Param('sitterId') sitterId: string,
  ): Promise<z.infer<typeof profileFileResponse>> {
    const file = await this.reports.profileFile(user.id, sitterId);
    if (!file) throw new NotFoundException('NOT_FOUND');
    return {
      ...file,
      now: withPhoto(file.now),
      suspension: file.suspension && {
        ...file.suspension,
        until: file.suspension.until?.toISOString() ?? null,
      },
      copies: file.copies.map((one) => ({ ...one, createdAt: one.createdAt.toISOString() })),
      reports: file.reports.map((one) => ({ ...one, createdAt: one.createdAt.toISOString() })),
      decisions: file.decisions.map((one) => ({ ...one, decidedAt: one.decidedAt.toISOString() })),
    };
  }

  @Get('profile-copies/:id/photo')
  @ApiProduces('image/webp')
  @ApiOkResponse({ schema: { type: 'string', format: 'binary' } })
  async adminProfilePhoto(
    @Param('id') id: string,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<StreamableFile> {
    const bytes = await this.reports.copyPhoto(id);
    if (!bytes) throw new NotFoundException('PHOTO_NOT_FOUND');
    reply.header('cache-control', 'private, no-store');
    reply.header('x-content-type-options', 'nosniff');
    return new StreamableFile(bytes, { type: 'image/webp' });
  }

  /** Keeps a profile, removes its photo, hides it, suspends the sitter or undoes a measure, with a reason kept for good. */
  @Put('sitters/:id/decision')
  @HttpCode(204)
  @ApiNoContentResponse()
  async decideProfile(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body({ schema: profileDecisionBody, pipes: [validate] })
    body: z.output<typeof profileDecisionBody>,
  ): Promise<void> {
    const refusal = await this.reports.decide({
      outcomes: [...new Set(body.outcomes)],
      hide: [...new Set(body.hide)],
      // Nobody has a gallery yet (spec 019, T007).
      photos: [],
      reason: body.reason,
      version: body.version,
      until: body.until ? new Date(body.until) : null,
      sitterId: id,
      adminId: user.id,
    });
    switch (refusal) {
      case null:
        return;
      case 'NOT_FOUND':
        throw new NotFoundException(refusal);
      case 'REASON_TOO_SHORT':
      case 'BAD_COMBINATION':
      case 'HIDE_REQUIRED':
      case 'PHOTOS_REQUIRED':
      case 'BAD_DATE':
        throw new UnprocessableEntityException(refusal);
      case 'CONFLICT_OF_INTEREST':
        throw new ForbiddenException(refusal);
      default:
        throw new ConflictException(refusal);
    }
  }
}

import {
  Controller,
  Get,
  NotFoundException,
  Param,
  Query,
  Res,
  StreamableFile,
} from '@nestjs/common';
import { ApiOkResponse, ApiProduces } from '@nestjs/swagger';
import type { FastifyReply } from 'fastify';
import { binary } from '../../media/adapters/photo-path.js';
import { DisputeEvidence } from '../application/dispute-evidence.js';
import { EvidenceLinks } from './evidence-links.js';

/**
 * Serves the pictures of a dispute to whoever holds a current address. The address is what proves the
 * right to see it (it is only handed to the two sides and to administrators), so there is no session
 * here: an `<img>` on a phone sends none. Anything wrong answers the same 404.
 */
@Controller('evidence')
export class EvidenceController {
  constructor(
    private readonly evidence: DisputeEvidence,
    private readonly links: EvidenceLinks,
  ) {}

  @Get(':bookingId/:photoId')
  @ApiProduces('image/webp')
  @ApiOkResponse({ schema: binary })
  async picture(
    @Param('bookingId') bookingId: string,
    @Param('photoId') photoId: string,
    @Query('expires') expires: string | undefined,
    @Query('signature') signature: string | undefined,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<StreamableFile> {
    if (!this.links.valid(bookingId, photoId, expires, signature)) {
      throw new NotFoundException('PHOTO_NOT_FOUND');
    }
    const bytes = await this.evidence.read(bookingId, photoId);
    if (!bytes) throw new NotFoundException('PHOTO_NOT_FOUND');
    reply.header('cache-control', 'private, no-store');
    reply.header('x-content-type-options', 'nosniff');
    return new StreamableFile(bytes, { type: 'image/webp' });
  }
}

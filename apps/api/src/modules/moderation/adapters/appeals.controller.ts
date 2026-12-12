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
  StandardSchemaValidationPipe,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ApiNoContentResponse, ApiNotFoundResponse, ApiOkResponse } from '@nestjs/swagger';
import type { z } from 'zod';
import { RateLimited } from '../../../rate-limit/rate-limit.guard.js';
import { Moderation } from '../application/moderation.js';
import { AppealLinks } from './appeal-links.js';
import { appealBody, appealViewResponse } from './moderation.schemas.js';

const validate = new StandardSchemaValidationPipe({
  errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
});

/**
 * For someone who cannot sign in: everything is done through the signed link of their email. A link
 * that is forged, expired or for another suspension is answered like one that does not exist.
 */
@Controller('appeals')
export class AppealsController {
  constructor(
    private readonly moderation: Moderation,
    private readonly links: AppealLinks,
  ) {}

  @Get(':token')
  @ApiOkResponse({ standardSchema: appealViewResponse })
  @ApiNotFoundResponse({ description: 'The link is wrong or has expired' })
  async appealView(@Param('token') token: string): Promise<z.infer<typeof appealViewResponse>> {
    const view = await this.found(token);
    return { ...view, until: view.until?.toISOString() ?? null };
  }

  @RateLimited(10)
  @Post(':token')
  @HttpCode(204)
  @ApiNoContentResponse()
  async appeal(
    @Param('token') token: string,
    @Body({ schema: appealBody, pipes: [validate] }) body: z.output<typeof appealBody>,
  ): Promise<void> {
    const id = this.links.read(token);
    if (!id) throw new NotFoundException('NOT_FOUND');
    const refusal = await this.moderation.appeal(id, body.statement);
    if (!refusal) return;
    if (refusal === 'NOT_FOUND') throw new NotFoundException(refusal);
    if (refusal === 'STATEMENT_TOO_SHORT') throw new UnprocessableEntityException(refusal);
    throw new ConflictException(refusal);
  }

  private async found(token: string) {
    const id = this.links.read(token);
    const view = id ? await this.moderation.appealView(id) : null;
    if (!view) throw new NotFoundException('NOT_FOUND');
    return view;
  }
}

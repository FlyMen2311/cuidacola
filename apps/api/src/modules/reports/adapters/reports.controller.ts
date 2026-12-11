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
  UseGuards,
} from '@nestjs/common';
import { ApiCookieAuth, ApiNoContentResponse } from '@nestjs/swagger';
import type { z } from 'zod';
import {
  CurrentUser,
  SessionGuard,
  type SessionUser,
} from '../../identity/adapters/session.guard.js';
import { Reports } from '../application/reports.js';
import { reportBody } from './report.schemas.js';

const validate = new StandardSchemaValidationPipe({
  errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
});

@Controller('me/bookings/:id/report')
@UseGuards(SessionGuard)
@ApiCookieAuth()
export class ReportsController {
  constructor(private readonly reports: Reports) {}

  @Post()
  @HttpCode(204)
  @ApiNoContentResponse()
  async reportBooking(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body({ schema: reportBody, pipes: [validate] }) body: z.output<typeof reportBody>,
  ): Promise<void> {
    const refusal = await this.reports.file(user.id, id, body);
    if (refusal === 'NOT_FOUND') throw new NotFoundException(refusal);
    if (refusal) throw new ConflictException(refusal);
  }
}

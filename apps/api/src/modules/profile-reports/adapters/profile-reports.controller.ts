import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  StandardSchemaValidationPipe,
  UseGuards,
} from '@nestjs/common';
import { ApiCookieAuth, ApiNoContentResponse } from '@nestjs/swagger';
import type { z } from 'zod';
import { RateLimited } from '../../../rate-limit/rate-limit.guard.js';
import {
  CurrentUser,
  OptionalSessionGuard,
  SessionGuard,
  type SessionUser,
} from '../../identity/adapters/session.guard.js';
import { refuseReport, reporterOf } from '../../reports/adapters/report-requests.js';
import { ProfileReports } from '../application/profile-reports.js';
import { profileReportBody } from './profile-report.schemas.js';

const validate = new StandardSchemaValidationPipe({
  errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
});

@Controller('sitters')
export class ProfileReportsController {
  constructor(private readonly reports: ProfileReports) {}

  /** Anyone who can see it may report it, except the sitter; without an account, leaving a name and an email. */
  @Post(':id/reports')
  @RateLimited(5)
  @UseGuards(OptionalSessionGuard)
  @HttpCode(204)
  @ApiNoContentResponse()
  async reportProfile(
    @CurrentUser() user: SessionUser | undefined,
    @Param('id') id: string,
    @Body({ schema: profileReportBody, pipes: [validate] }) body: z.output<
      typeof profileReportBody
    >,
  ): Promise<void> {
    const { reason, details = null } = body;
    refuseReport(await this.reports.file(reporterOf(user, body), id, { reason, details }));
  }
}

@Controller('me/measure')
@UseGuards(SessionGuard)
@ApiCookieAuth()
export class MyMeasureController {
  constructor(private readonly reports: ProfileReports) {}

  /** They have read why photos of their gallery were removed: there is nothing to correct (spec 019, D12). */
  @Post('seen')
  @HttpCode(204)
  @ApiNoContentResponse()
  async sawMeasure(@CurrentUser() user: SessionUser): Promise<void> {
    await this.reports.sawRemoval(user.id);
  }
}

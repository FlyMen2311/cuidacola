import {
  ConflictException,
  Controller,
  Get,
  HttpCode,
  Post,
  UnprocessableEntityException,
  UseGuards,
} from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse } from '@nestjs/swagger';
import type { z } from 'zod';
import {
  CurrentUser,
  SessionGuard,
  type SessionUser,
} from '../../identity/adapters/session.guard.js';
import { Payouts } from '../application/payouts.js';
import { onboardingResponse, payoutResponse } from './payout.schemas.js';

@Controller('me/payouts')
@UseGuards(SessionGuard)
@ApiCookieAuth()
export class PayoutsController {
  constructor(private readonly payouts: Payouts) {}

  @Get()
  @ApiOkResponse({ standardSchema: payoutResponse })
  async myPayouts(@CurrentUser() user: SessionUser): Promise<z.infer<typeof payoutResponse>> {
    return this.payouts.state(user.id);
  }

  @Post('onboarding')
  @HttpCode(200)
  @ApiOkResponse({ standardSchema: onboardingResponse })
  async startOnboarding(
    @CurrentUser() user: SessionUser,
  ): Promise<z.infer<typeof onboardingResponse>> {
    const result = await this.payouts.startOnboarding(user.id, user.email);
    if (result === 'NOT_NEEDED') throw new ConflictException(result);
    if (result === 'PROFILE_REQUIRED') throw new UnprocessableEntityException(result);
    return result;
  }
}

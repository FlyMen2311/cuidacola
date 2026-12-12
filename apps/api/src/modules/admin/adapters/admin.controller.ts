import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiNotFoundResponse, ApiOkResponse } from '@nestjs/swagger';
import { z } from 'zod';
import { SessionGuard } from '../../identity/adapters/session.guard.js';
import { AdminGuard } from './admin.guard.js';

const adminSessionResponse = z.object({ admin: z.literal(true) });

@Controller('admin')
@UseGuards(SessionGuard, AdminGuard)
@ApiCookieAuth()
export class AdminController {
  /** Whether this person may use the panel now: the screen asks before showing anything. */
  @Get('session')
  @ApiOkResponse({ standardSchema: adminSessionResponse })
  @ApiNotFoundResponse({ description: 'Not an administrator' })
  adminSession(): z.infer<typeof adminSessionResponse> {
    return { admin: true };
  }
}

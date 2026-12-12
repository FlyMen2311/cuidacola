import { Controller, Delete, Get, HttpCode, Param, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiNoContentResponse, ApiOkResponse } from '@nestjs/swagger';
import type { z } from 'zod';
import {
  CurrentUser,
  SessionGuard,
  type SessionUser,
} from '../../identity/adapters/session.guard.js';
import { Blocks } from '../application/blocks.js';
import { blockedResponse } from './block.schemas.js';

@Controller('me/blocks')
@UseGuards(SessionGuard)
@ApiCookieAuth()
export class BlocksController {
  constructor(private readonly blocks: Blocks) {}

  @Get()
  @ApiOkResponse({ standardSchema: blockedResponse })
  async blockedPeople(@CurrentUser() user: SessionUser): Promise<z.input<typeof blockedResponse>> {
    const list = await this.blocks.list(user.id);
    return { blocked: list.map((one) => ({ ...one, blockedAt: one.blockedAt.toISOString() })) };
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiNoContentResponse()
  async unblockPerson(@CurrentUser() user: SessionUser, @Param('id') id: string) {
    await this.blocks.unblock(user.id, id);
  }
}

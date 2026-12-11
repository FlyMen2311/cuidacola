import {
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  NotFoundException,
  UseGuards,
} from '@nestjs/common';
import { ApiCookieAuth, ApiNoContentResponse, ApiOkResponse } from '@nestjs/swagger';
import type { z } from 'zod';
import {
  CurrentUser,
  SessionGuard,
  type SessionUser,
} from '../../identity/adapters/session.guard.js';
import { MyData } from '../application/my-data.js';
import { exportResponse, photoPath } from './profile.schemas.js';

@Controller('me')
@UseGuards(SessionGuard)
@ApiCookieAuth()
export class MyDataController {
  constructor(private readonly myData: MyData) {}

  @Get('export')
  @ApiOkResponse({ standardSchema: exportResponse })
  async exportData(@CurrentUser() user: SessionUser): Promise<z.input<typeof exportResponse>> {
    const data = await this.myData.export(user.id);
    if (!data) throw new NotFoundException();
    const { photoKey, ...rest } = data;
    // Dates travel as text.
    return JSON.parse(JSON.stringify({ ...rest, photo: photoKey && photoPath(photoKey) }));
  }

  @Delete()
  @HttpCode(204)
  @ApiNoContentResponse()
  async deleteAccount(@CurrentUser() user: SessionUser): Promise<void> {
    if (!(await this.myData.delete(user))) throw new ForbiddenException('SIGN_IN_AGAIN');
  }
}

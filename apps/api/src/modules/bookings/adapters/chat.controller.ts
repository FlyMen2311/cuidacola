import {
  Body,
  ConflictException,
  Controller,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  NotFoundException,
  Param,
  Post,
  Put,
  Query,
  StandardSchemaValidationPipe,
  UseGuards,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiQuery,
} from '@nestjs/swagger';
import type { z } from 'zod';
import {
  CurrentUser,
  SessionGuard,
  type SessionUser,
} from '../../identity/adapters/session.guard.js';
import { Chat } from '../application/chat.js';
import {
  chatBody,
  chatMessageResponse,
  chatResponse,
  readBody,
  shownMessage,
} from './booking.schemas.js';

const validate = new StandardSchemaValidationPipe({
  errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
});

@Controller('me/bookings/:id/messages')
@UseGuards(SessionGuard)
@ApiCookieAuth()
export class ChatController {
  constructor(private readonly chat: Chat) {}

  @Get()
  @ApiQuery({ name: 'after', type: String, required: false })
  @ApiOkResponse({ standardSchema: chatResponse })
  async listMessages(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Query('after') after?: string,
  ): Promise<z.infer<typeof chatResponse>> {
    const found = await this.chat.read(user.id, id, after ? String(after) : undefined);
    if (!found) throw new NotFoundException('NOT_FOUND');
    return {
      open: found.open,
      messages: found.messages.map((message) => shownMessage(user.id, message)),
    };
  }

  @Post()
  @ApiCreatedResponse({ standardSchema: chatMessageResponse })
  async sendMessage(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body({ schema: chatBody, pipes: [validate] }) body: z.output<typeof chatBody>,
  ): Promise<z.infer<typeof chatMessageResponse>> {
    const result = await this.chat.write(user.id, id, body.body);
    if (result === 'NOT_FOUND') throw new NotFoundException(result);
    if (result === 'CHAT_CLOSED') throw new ConflictException(result);
    if (result === 'TOO_FAST') throw new HttpException(result, HttpStatus.TOO_MANY_REQUESTS);
    return shownMessage(user.id, result);
  }

  @Put('read')
  @HttpCode(204)
  @ApiNoContentResponse()
  async markRead(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body({ schema: readBody, pipes: [validate] }) body: z.output<typeof readBody>,
  ): Promise<void> {
    if (!(await this.chat.markRead(user.id, id, body.upTo))) {
      throw new NotFoundException('NOT_FOUND');
    }
  }
}

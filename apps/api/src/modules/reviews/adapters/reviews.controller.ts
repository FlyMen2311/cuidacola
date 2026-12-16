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
  Post,
  Query,
  StandardSchemaValidationPipe,
  UnprocessableEntityException,
  UseGuards,
} from '@nestjs/common';
import { ApiCookieAuth, ApiNoContentResponse, ApiOkResponse, ApiQuery } from '@nestjs/swagger';
import type { z } from 'zod';
import {
  CurrentUser,
  SessionGuard,
  type SessionUser,
} from '../../identity/adapters/session.guard.js';
import { Reviews } from '../application/reviews.js';
import { DIRECTIONS } from '../domain/review.js';
import {
  bookingReviewResponse,
  replyBody,
  reviewBody,
  sitterReviewsResponse,
} from './review.schemas.js';

const validate = new StandardSchemaValidationPipe({
  errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
});

@Controller()
export class ReviewsController {
  constructor(private readonly reviews: Reviews) {}

  @Get('me/bookings/:id/review')
  @UseGuards(SessionGuard)
  @ApiCookieAuth()
  @ApiOkResponse({ standardSchema: bookingReviewResponse })
  async bookingReview(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
  ): Promise<z.infer<typeof bookingReviewResponse>> {
    const found = await this.reviews.ofBooking(user.id, id);
    if (!found) throw new NotFoundException('NOT_FOUND');
    return found;
  }

  @Post('me/bookings/:id/review')
  @UseGuards(SessionGuard)
  @ApiCookieAuth()
  @HttpCode(204)
  @ApiNoContentResponse()
  async writeReview(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body({ schema: reviewBody, pipes: [validate] }) body: z.output<typeof reviewBody>,
  ): Promise<void> {
    const refusal = await this.reviews.write(user.id, id, body);
    if (refusal === 'NOT_FOUND') throw new NotFoundException(refusal);
    if (refusal) throw new ConflictException(refusal);
  }

  @Post('me/bookings/:id/reviews/:direction/reply')
  @UseGuards(SessionGuard)
  @ApiCookieAuth()
  @HttpCode(204)
  @ApiNoContentResponse()
  async replyToReview(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Param('direction') direction: string,
    @Body({ schema: replyBody, pipes: [validate] }) body: z.output<typeof replyBody>,
  ): Promise<void> {
    const side = DIRECTIONS.find((one) => one === direction);
    if (!side) throw new UnprocessableEntityException('DIRECTION');
    const refusal = await this.reviews.reply(user.id, id, side, body.body);
    if (refusal === 'NOT_FOUND') throw new NotFoundException(refusal);
    if (refusal === 'NOT_THE_SUBJECT') throw new ForbiddenException(refusal);
    if (refusal) throw new ConflictException(refusal);
  }

  @Get('sitters/:id/reviews')
  @ApiQuery({ name: 'page', type: Number, required: false })
  @ApiOkResponse({ standardSchema: sitterReviewsResponse })
  async sitterReviews(
    @Param('id') id: string,
    @Query('page') page?: string,
  ): Promise<z.infer<typeof sitterReviewsResponse>> {
    const number = Math.min(Math.max(Number.parseInt(page ?? '1', 10) || 1, 1), 500);
    const { reviews, ...rest } = await this.reviews.ofSitter(id, number);
    return {
      ...rest,
      reviews: reviews.map((one) => ({
        id: one.id,
        rating: one.rating,
        comment: one.comment,
        commentHidden: one.commentHidden,
        author: `${one.authorFirstName} ${([...one.authorLastName][0] ?? '').toLocaleUpperCase('es')}.`,
        writtenAt: one.writtenAt.toISOString(),
        reply: one.reply && {
          id: one.reply.id,
          body: one.reply.body,
          writtenAt: one.reply.writtenAt.toISOString(),
        },
      })),
    };
  }
}

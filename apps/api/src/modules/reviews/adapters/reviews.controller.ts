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
  Query,
  StandardSchemaValidationPipe,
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
import { bookingReviewResponse, reviewBody, sitterReviewsResponse } from './review.schemas.js';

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
        rating: one.rating,
        comment: one.comment,
        author: `${one.authorFirstName} ${([...one.authorLastName][0] ?? '').toLocaleUpperCase('es')}.`,
        writtenAt: one.writtenAt.toISOString(),
      })),
    };
  }
}

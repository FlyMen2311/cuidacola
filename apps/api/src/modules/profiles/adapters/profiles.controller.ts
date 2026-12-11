import {
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  HttpStatus,
  NotFoundException,
  Param,
  Put,
  StandardSchemaValidationPipe,
  UseGuards,
} from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse } from '@nestjs/swagger';
import type { z } from 'zod';
import {
  CurrentUser,
  SessionGuard,
  type SessionUser,
} from '../../identity/adapters/session.guard.js';
import { Profiles } from '../application/profiles.js';
import { type Profile, publicView } from '../domain/profile.js';
import {
  meResponse,
  profileBody,
  profileResponse,
  publicProfileResponse,
  sitterBody,
} from './profile.schemas.js';

const validate = new StandardSchemaValidationPipe({
  errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
});

// Leaves the internal user id out of the answers about oneself.
const own = ({ userId: _, ...rest }: Profile) => rest;

@Controller()
export class ProfilesController {
  constructor(private readonly profiles: Profiles) {}

  @Get('me')
  @UseGuards(SessionGuard)
  @ApiCookieAuth()
  @ApiOkResponse({ standardSchema: meResponse })
  async me(@CurrentUser() user: SessionUser): Promise<z.infer<typeof meResponse>> {
    const profile = await this.profiles.find(user.id);
    return {
      account: { name: user.name, email: user.email, emailVerified: user.emailVerified },
      profile: profile ? own(profile) : null,
      preview: profile ? publicView(profile) : null,
    };
  }

  // PUT only: it always needs a CORS preflight, so another site cannot send it for you.
  @Put('me/profile')
  @UseGuards(SessionGuard)
  @ApiCookieAuth()
  @ApiOkResponse({ standardSchema: profileResponse })
  async saveProfile(
    @CurrentUser() user: SessionUser,
    @Body({ schema: profileBody, pipes: [validate] }) body: z.output<typeof profileBody>,
  ): Promise<z.infer<typeof profileResponse>> {
    return own(await this.profiles.save(user.id, body));
  }

  @Put('me/sitter')
  @UseGuards(SessionGuard)
  @ApiCookieAuth()
  @ApiOkResponse({ standardSchema: profileResponse })
  async setSitter(
    @CurrentUser() user: SessionUser,
    @Body({ schema: sitterBody, pipes: [validate] }) body: z.output<typeof sitterBody>,
  ): Promise<z.infer<typeof profileResponse>> {
    const result = await this.profiles.setSitter(user, body.enabled);
    if ('profile' in result) return own(result.profile);
    if (result.refusal === 'EMAIL_NOT_VERIFIED') throw new ForbiddenException(result.refusal);
    throw new ConflictException(result.refusal);
  }

  @Get('profiles/:id')
  @ApiOkResponse({ standardSchema: publicProfileResponse })
  async publicProfile(@Param('id') id: string): Promise<z.infer<typeof publicProfileResponse>> {
    const profile = await this.profiles.publicProfile(id);
    if (!profile) throw new NotFoundException('PROFILE_NOT_FOUND');
    return profile;
  }
}

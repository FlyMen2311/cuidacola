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
import { photoPath } from '../../media/adapters/photo-path.js';
import { Profiles } from '../application/profiles.js';
import { type Profile, type PublicProfile, publicView } from '../domain/profile.js';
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

// Leaves the internal user id and the storage key out of the answers about oneself.
const own = ({ userId: _, photoKey: __, ...rest }: Profile) => rest;

const shown = ({ photoKey, ...rest }: PublicProfile) => ({
  ...rest,
  photo: photoKey && photoPath(photoKey),
});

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
      photo: profile?.photoKey ? photoPath(profile.photoKey) : null,
      preview: profile ? shown(publicView(profile)) : null,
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
    return shown(profile);
  }
}

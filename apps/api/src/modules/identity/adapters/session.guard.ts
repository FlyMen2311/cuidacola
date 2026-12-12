import {
  type CanActivate,
  createParamDecorator,
  type ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { fromNodeHeaders } from 'better-auth/node';
import type { FastifyRequest } from 'fastify';
import { AUTH } from '../auth.token.js';
import type { Auth } from './auth.js';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  /** When this session was opened. */
  signedInAt: Date;
  /** Whether they accepted the terms and confirmed their age (a Google account has not at first). */
  consented: boolean;
}

const WITHOUT_CONSENT = 'withoutConsent';
/** For the few routes a person may use before consenting: seeing who they are, and consenting. */
export const WithoutConsent = () => SetMetadata(WITHOUT_CONSENT, true);

type Authenticated = FastifyRequest & { user?: SessionUser };

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    @Inject(AUTH) private readonly auth: Auth,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Authenticated>();
    // Only reads: renewing a session also means sending a new cookie, which the client's own
    // session check does. Renewing here would leave the browser with the old one.
    const session = await this.auth.api.getSession({
      headers: fromNodeHeaders(request.headers),
      query: { disableRefresh: true },
    });
    if (!session) throw new UnauthorizedException();
    const { id, name, email, emailVerified } = session.user;
    const consented = Boolean((session.user as { termsAcceptedAt?: Date | null }).termsAcceptedAt);
    request.user = {
      id,
      name,
      email,
      emailVerified,
      signedInAt: session.session.createdAt,
      consented,
    };
    const exempt = this.reflector.getAllAndOverride<boolean>(WITHOUT_CONSENT, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!consented && !exempt) throw new ForbiddenException('CONSENT_REQUIRED');
    return true;
  }
}

/** The signed-in person. Only on routes behind SessionGuard. */
export const CurrentUser = createParamDecorator(
  (_: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<Authenticated>().user,
);

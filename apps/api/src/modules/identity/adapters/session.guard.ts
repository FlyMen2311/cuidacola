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

async function sessionUser(auth: Auth, request: FastifyRequest): Promise<SessionUser | null> {
  // Only reads: renewing a session also means sending a new cookie, which the client's own
  // session check does. Renewing here would leave the browser with the old one.
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(request.headers),
    query: { disableRefresh: true },
  });
  if (!session) return null;
  const { id, name, email, emailVerified } = session.user;
  return {
    id,
    name,
    email,
    emailVerified,
    signedInAt: session.session.createdAt,
    consented: Boolean((session.user as { termsAcceptedAt?: Date | null }).termsAcceptedAt),
  };
}

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    @Inject(AUTH) private readonly auth: Auth,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Authenticated>();
    const user = await sessionUser(this.auth, request);
    if (!user) throw new UnauthorizedException();
    request.user = user;
    const exempt = this.reflector.getAllAndOverride<boolean>(WITHOUT_CONSENT, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!user.consented && !exempt) throw new ForbiddenException('CONSENT_REQUIRED');
    return true;
  }
}

/**
 * For what anyone may do, where who is signed in matters: the person if there is a session, and
 * nobody otherwise. It never stops a request.
 */
@Injectable()
export class OptionalSessionGuard implements CanActivate {
  constructor(@Inject(AUTH) private readonly auth: Auth) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Authenticated>();
    request.user = (await sessionUser(this.auth, request)) ?? undefined;
    return true;
  }
}

/** The signed-in person. Only on routes behind SessionGuard (or OptionalSessionGuard, where there may be none). */
export const CurrentUser = createParamDecorator(
  (_: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<Authenticated>().user,
);

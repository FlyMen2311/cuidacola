import {
  type CanActivate,
  createParamDecorator,
  type ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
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
}

type Authenticated = FastifyRequest & { user?: SessionUser };

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(@Inject(AUTH) private readonly auth: Auth) {}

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
    request.user = { id, name, email, emailVerified, signedInAt: session.session.createdAt };
    return true;
  }
}

/** The signed-in person. Only on routes behind SessionGuard. */
export const CurrentUser = createParamDecorator(
  (_: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<Authenticated>().user,
);

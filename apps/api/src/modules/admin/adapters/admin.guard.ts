import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import type { SessionUser } from '../../identity/adapters/session.guard.js';
import { isRecentSignIn } from '../../profiles/domain/account.js';
import { AdminRepository } from '../application/admin-repository.port.js';

/**
 * Behind `SessionGuard`. Whoever is not an admin gets a 404, as if there were nothing here, so the
 * panel does not announce itself. An admin must also have signed in a moment ago: a session left open
 * on a shared screen must not be enough to decide on someone's money (spec 010, FR-012).
 */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly admins: AdminRepository) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const { user } = context.switchToHttp().getRequest<FastifyRequest & { user?: SessionUser }>();
    if (!user || !(await this.admins.isAdmin(user.id))) throw new NotFoundException();
    if (!isRecentSignIn(user.signedInAt, new Date())) throw new ForbiddenException('SIGN_IN_AGAIN');
    return true;
  }
}

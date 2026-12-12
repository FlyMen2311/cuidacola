import { timingSafeEqual } from 'node:crypto';
import {
  type CanActivate,
  type ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { env } from '../config/env.js';
import { RateLimiter } from './rate-limiter.js';

const WINDOW_SECONDS = 60;
const LIMIT = 'rateLimit';
const SKIP = 'skipRateLimit';

/** The web server, when it shows the key both share. Compared in constant time. */
function isInternal(sent: string | string[] | undefined, key: string | undefined): boolean {
  if (!key || typeof sent !== 'string') return false;
  const a = Buffer.from(sent);
  const b = Buffer.from(key);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** A stricter limit for one route, on top of the general one. */
export const RateLimited = (max: number) => SetMetadata(LIMIT, max);
/** For what must always answer, like the check the containers make of themselves. */
export const SkipRateLimit = () => SetMetadata(SKIP, true);

/**
 * Limits how often one address may call the API: a general allowance for everything, and a smaller
 * one for the routes marked with `RateLimited`. If the count cannot be kept, the request goes through:
 * a broken limiter must not take the service down with it.
 */
@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly logger = new Logger('RateLimit');
  private calls = 0;

  constructor(
    private readonly limiter: RateLimiter,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const config = env();
    if (!config.API_RATE_LIMIT) return true;
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(SKIP, targets)) return true;

    const http = context.switchToHttp();
    const request = http.getRequest<FastifyRequest>();
    if (isInternal(request.headers['x-internal-key'], config.INTERNAL_API_KEY)) return true;
    const ip = request.ip;
    const route = `${context.getClass().name}.${context.getHandler().name}`;
    const own = this.reflector.getAllAndOverride<number | undefined>(LIMIT, targets);
    try {
      const checks = [
        { key: `api:${ip}`, max: config.API_RATE_LIMIT_PER_MINUTE },
        ...(own ? [{ key: `api:${ip}:${route}`, max: own }] : []),
      ];
      for (const { key, max } of checks) {
        const { allowed, retryAfter } = await this.limiter.hit(key, WINDOW_SECONDS, max);
        if (!allowed) {
          http.getResponse<FastifyReply>().header('retry-after', String(retryAfter));
          throw new HttpException('TOO_MANY_REQUESTS', HttpStatus.TOO_MANY_REQUESTS);
        }
      }
      // Now and then, so the table does not grow with every address that ever came.
      if (++this.calls % 500 === 0) void this.limiter.tidy(24 * 60 * 60).catch(() => {});
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.warn(`Not counted: ${(error as Error).message}`);
    }
    return true;
  }
}

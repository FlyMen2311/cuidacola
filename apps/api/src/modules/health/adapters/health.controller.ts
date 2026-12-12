import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import { SkipRateLimit } from '../../../rate-limit/rate-limit.guard.js';
import { CheckHealth } from '../application/check-health.js';
import type { HealthReport } from '../domain/health.js';

// The containers ask this of themselves all the time, and must always get an answer.
@SkipRateLimit()
@Controller('health')
export class HealthController {
  constructor(private readonly checkHealth: CheckHealth) {}

  @Get()
  async get(@Res({ passthrough: true }) reply: FastifyReply): Promise<HealthReport> {
    const report = await this.checkHealth.execute();
    if (report.status !== 'ok') reply.status(HttpStatus.SERVICE_UNAVAILABLE);
    return report;
  }
}

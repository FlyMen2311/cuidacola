import { type HealthReport, reportFrom } from '../domain/health.js';
import type { DatabaseProbe } from './database-probe.port.js';

export class CheckHealth {
  constructor(private readonly database: DatabaseProbe) {}

  async execute(): Promise<HealthReport> {
    return reportFrom(await this.database.isUp());
  }
}

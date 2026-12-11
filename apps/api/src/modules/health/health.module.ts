import { Module } from '@nestjs/common';
import { HealthController } from './adapters/health.controller.js';
import { PostgresDatabaseProbe } from './adapters/postgres-database-probe.js';
import { CheckHealth } from './application/check-health.js';
import { DatabaseProbe } from './application/database-probe.port.js';

@Module({
  controllers: [HealthController],
  providers: [
    { provide: DatabaseProbe, useClass: PostgresDatabaseProbe },
    {
      provide: CheckHealth,
      useFactory: (probe: DatabaseProbe) => new CheckHealth(probe),
      inject: [DatabaseProbe],
    },
  ],
})
export class HealthModule {}

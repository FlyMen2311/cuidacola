import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import pg from 'pg';
import { env } from '../../../config/env.js';
import { DatabaseProbe } from '../application/database-probe.port.js';

@Injectable()
export class PostgresDatabaseProbe extends DatabaseProbe implements OnModuleDestroy {
  private readonly pool = new pg.Pool({
    connectionString: env().DATABASE_URL,
    connectionTimeoutMillis: 2000,
  });

  constructor() {
    super();
    // An idle client losing its connection must not crash the process.
    this.pool.on('error', () => {});
  }

  async isUp(): Promise<boolean> {
    try {
      await this.pool.query('select 1');
      return true;
    } catch {
      return false;
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }
}

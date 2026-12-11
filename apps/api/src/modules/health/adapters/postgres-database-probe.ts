import { Inject, Injectable } from '@nestjs/common';
import type pg from 'pg';
import { PG_POOL } from '../../../database/database.module.js';
import { DatabaseProbe } from '../application/database-probe.port.js';

@Injectable()
export class PostgresDatabaseProbe extends DatabaseProbe {
  constructor(@Inject(PG_POOL) private readonly pool: pg.Pool) {
    super();
  }

  async isUp(): Promise<boolean> {
    try {
      await this.pool.query('select 1');
      return true;
    } catch {
      return false;
    }
  }
}

import { Inject, Injectable } from '@nestjs/common';
import type pg from 'pg';
import { PG_POOL } from '../../../database/database.module.js';
import { DatabaseProbe } from '../application/database-probe.port.js';

/** The container asks with three seconds to answer: a hung database has to be told before that. */
const PROBE = { text: 'select 1', query_timeout: 2000 };

@Injectable()
export class PostgresDatabaseProbe extends DatabaseProbe {
  constructor(@Inject(PG_POOL) private readonly pool: pg.Pool) {
    super();
  }

  async isUp(): Promise<boolean> {
    try {
      await this.pool.query(PROBE);
      return true;
    } catch {
      return false;
    }
  }
}

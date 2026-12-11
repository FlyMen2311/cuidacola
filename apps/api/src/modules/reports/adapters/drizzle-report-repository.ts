import { Inject, Injectable } from '@nestjs/common';
import { DATABASE, type Database } from '../../../database/database.module.js';
import { report } from '../../../database/schema.js';
import { ReportRepository } from '../application/report-repository.port.js';
import type { Report } from '../domain/report.js';

@Injectable()
export class DrizzleReportRepository extends ReportRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {
    super();
  }

  async add(one: Report) {
    // The unique index decides when two arrive together.
    const added = await this.db
      .insert(report)
      .values(one)
      .onConflictDoNothing()
      .returning({ id: report.id });
    return added.length > 0 ? ('ADDED' as const) : ('ALREADY_REPORTED' as const);
  }
}

import type { Report } from '../domain/report.js';

export abstract class ReportRepository {
  abstract add(report: Report): Promise<'ADDED' | 'ALREADY_REPORTED'>;
}

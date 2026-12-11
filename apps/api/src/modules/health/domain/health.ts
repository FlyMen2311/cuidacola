export type HealthStatus = 'ok' | 'degraded';

export interface HealthReport {
  status: HealthStatus;
  database: 'up' | 'down';
}

export function reportFrom(databaseUp: boolean): HealthReport {
  return databaseUp ? { status: 'ok', database: 'up' } : { status: 'degraded', database: 'down' };
}

import { describe, expect, it } from 'vitest';
import { CheckHealth } from './check-health.js';

describe('CheckHealth', () => {
  it('is ok when the database answers', async () => {
    const result = await new CheckHealth({ isUp: async () => true }).execute();
    expect(result).toEqual({ status: 'ok', database: 'up' });
  });

  it('is degraded when the database does not answer', async () => {
    const result = await new CheckHealth({ isUp: async () => false }).execute();
    expect(result).toEqual({ status: 'degraded', database: 'down' });
  });
});

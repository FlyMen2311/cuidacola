import { type AddressInfo, connect, createServer, type Server, type Socket } from 'node:net';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createPool } from '../src/database/pool.js';
import { PostgresDatabaseProbe } from '../src/modules/health/adapters/postgres-database-probe.js';

/** A database that stops answering with the connection open: a wire that can be frozen in the middle. */
describe('a database that hangs', () => {
  let container: StartedPostgreSqlContainer;
  let wire: Server;
  let pool: pg.Pool;
  const sockets: Socket[] = [];

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgis/postgis:18-3.7-alpine').start();
    wire = createServer((near) => {
      const far = connect(container.getPort(), container.getHost());
      for (const socket of [near, far]) {
        socket.on('error', () => {});
        sockets.push(socket);
      }
      near.pipe(far).pipe(near);
    });
    await new Promise<void>((ready) => wire.listen(0, '127.0.0.1', ready));
    const url = new URL(container.getConnectionUri());
    url.hostname = '127.0.0.1';
    url.port = String((wire.address() as AddressInfo).port);
    pool = createPool(url.toString());
  }, 120_000);

  afterAll(async () => {
    for (const socket of sockets) socket.destroy();
    await pool?.end();
    wire?.close();
    await container?.stop();
  });

  it('puts an end to a query that never finishes', async () => {
    const { rows } = await pool.query('show statement_timeout');
    expect(rows[0].statement_timeout).toBe('10s');
  });

  it('is told as down soon, before whoever asks gives up', async () => {
    const probe = new PostgresDatabaseProbe(pool);
    expect(await probe.isUp()).toBe(true);
    for (const socket of sockets) socket.unpipe().pause();
    const asked = Date.now();
    expect(await probe.isUp()).toBe(false);
    // The check of the container gives up at three seconds.
    expect(Date.now() - asked).toBeLessThan(2900);
  });
});

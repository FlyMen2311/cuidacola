import pg from 'pg';

export function createPool(connectionString: string): pg.Pool {
  const pool = new pg.Pool({
    connectionString,
    connectionTimeoutMillis: 2000,
    // The database itself drops a query that takes this long…
    statement_timeout: 10_000,
    // …and if it does not even answer, nobody is left waiting for ever.
    query_timeout: 12_000,
  });
  // An idle client losing its connection must not crash the process.
  pool.on('error', (error) => console.error('Idle database client failed', error.message));
  return pool;
}

// Spec 025, T002: the demo data only on this machine, with real photos.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import pg from 'pg';

import { local } from './seed.mjs';

const seed = new URL('./seed.mjs', import.meta.url).pathname;

test('only this machine counts as local', () => {
  assert.equal(local('http://localhost:3000/v1'), true);
  assert.equal(local('http://127.0.0.1:3000/v1'), true);
  assert.equal(local('https://api.cuidacola.es/v1'), false);
  assert.equal(local('http://localhost.example.com/v1'), false);
});

test('refuses any other address, and touches nothing', () => {
  const run = spawnSync(process.execPath, [seed], {
    env: { ...process.env, DEMO_API: 'https://api.cuidacola.es/v1' },
    encoding: 'utf8',
  });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /only runs against this machine/);
  assert.equal(run.stdout, '');
});

const up = await fetch('http://localhost:3000/v1/health')
  .then((response) => response.ok)
  .catch(() => false);

// It writes demo accounts, so only when asked for: `DEMO_TEST=1 node --test demo/`.
const asked = process.env.DEMO_TEST === '1';

test('creates the six sitters with their face and their home', {
  skip: (!asked && 'set DEMO_TEST=1 to run it') || (!up && 'the stack is not up'),
}, async () => {
  const before = new Date();
  // `--again`: this machine may hold a set already, and a plain run would stop.
  const run = spawnSync(process.execPath, [seed, '--again'], {
    encoding: 'utf8',
    timeout: 300_000,
  });
  assert.equal(run.status, 0, run.stderr);

  process.loadEnvFile(new URL('../../.env', import.meta.url));
  const client = new pg.Client({
    host: '127.0.0.1',
    user: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,
    database: process.env.POSTGRES_DB,
  });
  await client.connect();
  try {
    const { rows } = await client.query(
      `select p.first_name, p.photo_key, (select count(*) from gallery_photo g where g.user_id = u.id)::int as home
         from "user" u join profile p on p.user_id = u.id
        where u.email like 'demo-%' and u.created_at >= $1 and p.sitter_enabled`,
      [before],
    );
    assert.deepEqual(rows.map((row) => row.first_name).sort(), [
      'Carmen',
      'Dani',
      'Elena',
      'Javier',
      'Lucía',
      'Marc',
    ]);
    for (const row of rows) {
      assert.ok(row.photo_key, `${row.first_name} has a face`);
      assert.ok(row.home > 0, `${row.first_name} has photos of the home`);
    }
  } finally {
    await client.end();
  }
});

test('a second run adds nothing, and says how to make another set', {
  skip: (!asked && 'set DEMO_TEST=1 to run it') || (!up && 'the stack is not up'),
}, async () => {
  process.loadEnvFile(new URL('../../.env', import.meta.url));
  const count = async () => {
    const client = new pg.Client({
      host: '127.0.0.1',
      user: process.env.POSTGRES_USER,
      password: process.env.POSTGRES_PASSWORD,
      database: process.env.POSTGRES_DB,
    });
    await client.connect();
    try {
      const { rows } = await client.query(
        `select count(*)::int as n from "user" where email like 'demo-%@example.com'`,
      );
      return rows[0].n;
    } finally {
      await client.end();
    }
  };
  const before = await count();
  assert.ok(before > 0, 'the test before made a set');
  const run = spawnSync(process.execPath, [seed], { encoding: 'utf8', timeout: 60_000 });
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /already/);
  assert.match(run.stdout, /--again/);
  assert.equal(await count(), before);
});

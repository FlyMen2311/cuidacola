// Rehearsal of restoring a backup (spec 012, T012). Against the local stack (`docker compose up --wait`):
//   node scripts/restore-drill.mjs
// It signs up two people, takes a backup, erases one through the API, restores the backup into a scratch
// database, and checks that the erased person comes back with it and goes again with `reapply-erasures`.
// The scratch database is dropped at the end, and the two people are left in the local database.
import { execFileSync } from 'node:child_process';

const API = process.env.API ?? 'http://localhost:3000/v1';
const MAIL = process.env.MAIL ?? 'http://localhost:8025';
const ORIGIN = 'http://localhost:8080';
const PASSWORD = 'una-clave-larga-y-rara-42';
const run = Date.now();
const DB = 'restore_drill';

const sh = (args, input) =>
  execFileSync('docker', ['compose', ...args], {
    input,
    maxBuffer: 1 << 28,
    encoding: input ? undefined : 'buffer',
  });
const dbEnv = (name) => sh(['exec', '-T', 'db', 'printenv', name]).toString().trim();
const USER = dbEnv('POSTGRES_USER');
const MAIN_DB = dbEnv('POSTGRES_DB');
const psql = (db, sql) =>
  sh(['exec', '-T', 'db', 'psql', '-U', USER, '-d', db, '-Atc', sql]).toString().trim();

let step = 0;
const say = (message) => console.log(`${++step}. ${message}`);
const check = (ok, message) => {
  if (!ok) throw new Error(`FAILED: ${message}`);
  console.log(`   ok: ${message}`);
};

async function api(path, { method = 'GET', body, cookie } = {}) {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: {
      origin: ORIGIN,
      // Only with a body: a DELETE that says it carries JSON and carries nothing is refused.
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...(cookie ? { cookie } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    redirect: 'manual',
  });
  return response;
}

async function signUp(name) {
  const email = `drill-${name}-${run}@example.com`;
  const created = await api('/auth/sign-up/email', {
    method: 'POST',
    body: { email, password: PASSWORD, name, acceptTerms: true, isAdult: true },
  });
  if (!created.ok) throw new Error(`sign-up failed: ${created.status} ${await created.text()}`);
  let link;
  for (let i = 0; i < 20 && !link; i += 1) {
    const list = await (
      await fetch(`${MAIL}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`)
    ).json();
    const id = list.messages?.[0]?.ID;
    if (id)
      link = (await (await fetch(`${MAIL}/api/v1/message/${id}`)).json()).Text.match(
        /https?:\/\/\S+/,
      )?.[0];
    else await new Promise((r) => setTimeout(r, 500));
  }
  if (!link) throw new Error('no verification mail');
  const url = new URL(link);
  await fetch(`${API.replace(/\/v1$/, '')}${url.pathname}${url.search}`, { redirect: 'manual' });
  const login = await api('/auth/sign-in/email', {
    method: 'POST',
    body: { email, password: PASSWORD },
  });
  const cookie = login.headers
    .getSetCookie()
    .map((c) => c.split(';')[0])
    .join('; ');
  return { email, cookie };
}

const exists = (db, email) =>
  psql(db, `select count(*) from "user" where email = '${email}'`) === '1';

try {
  say('two people sign up');
  const stays = await signUp('stays');
  const leaves = await signUp('leaves');
  check(exists(MAIN_DB, stays.email) && exists(MAIN_DB, leaves.email), 'both are in the database');

  say('a backup is taken (custom format, as docs/copias.md says)');
  const dump = sh([
    'exec',
    '-T',
    'db',
    'pg_dump',
    '-U',
    USER,
    '-d',
    MAIN_DB,
    '-Fc',
    '--no-owner',
    '--no-privileges',
  ]);
  check(dump.length > 1000, `backup of ${dump.length} bytes`);

  say('one of them asks to be erased, after the backup');
  const erased = await api('/me', { method: 'DELETE', cookie: leaves.cookie });
  check(erased.status === 204, `DELETE /me answered ${erased.status}`);
  check(!exists(MAIN_DB, leaves.email), 'she is gone from the live database');

  say('the backup is restored into a scratch database');
  psql('postgres', `drop database if exists ${DB}`);
  psql('postgres', `create database ${DB}`);
  sh(
    [
      'exec',
      '-T',
      'db',
      'pg_restore',
      '-U',
      USER,
      '-d',
      DB,
      '--no-owner',
      '--no-privileges',
      '--exit-on-error',
    ],
    dump,
  );
  check(
    exists(DB, leaves.email),
    'the restore brings her back (this is the problem the ledger solves)',
  );

  say('reapply-erasures runs against the restored database');
  const url = `postgres://${USER}:${dbEnv('POSTGRES_PASSWORD')}@db:5432/${DB}`;
  const output = sh([
    'run',
    '--rm',
    '--no-deps',
    '-e',
    `DATABASE_URL=${url}`,
    'api',
    'node',
    'dist/database/reapply-erasures.cli.js',
  ]).toString();
  console.log(`   ${output.trim()}`);
  check(!exists(DB, leaves.email), 'she is gone from the restored database');
  check(exists(DB, stays.email), 'the other person is still there');

  console.log('\nRestore drill passed.');
} finally {
  try {
    psql('postgres', `drop database if exists ${DB}`);
  } catch {}
}

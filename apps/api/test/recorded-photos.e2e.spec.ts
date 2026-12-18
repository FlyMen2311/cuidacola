import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runMigrations } from '../src/database/migrate.js';
import * as schema from '../src/database/schema.js';
import { DrizzleRecordedPhotos } from '../src/modules/media/adapters/drizzle-recorded-photos.js';

const {
  booking,
  dispute,
  disputePhoto,
  galleryPhoto,
  pet,
  profile,
  profileCopy,
  profileCopyPhoto,
  user,
} = schema;

describe('the photos in use', () => {
  let database: StartedPostgreSqlContainer;
  let pool: pg.Pool;

  beforeAll(async () => {
    database = await new PostgreSqlContainer('postgis/postgis:18-3.7-alpine').start();
    await runMigrations(database.getConnectionUri());
    pool = new pg.Pool({ connectionString: database.getConnectionUri() });
  });

  afterAll(async () => {
    await pool?.end();
    await database?.stop();
  });

  it('are the photo of each profile and pet, both sizes of the gallery, the copies and the evidence', async () => {
    const db = drizzle(pool, { schema });
    await db.insert(user).values([
      { id: 'ana', name: 'Ana', email: 'ana@example.com' },
      { id: 'vera', name: 'Vera', email: 'vera@example.com' },
    ]);
    await db.insert(profile).values([
      {
        userId: 'vera',
        firstName: 'Vera',
        lastName: 'Soler',
        postalCode: '46006',
        city: 'Valencia',
        photoKey: 'cara.webp',
      },
      { userId: 'ana', firstName: 'Ana', lastName: 'Gil', postalCode: '46006', city: 'Valencia' },
    ]);
    await db.insert(pet).values([
      { id: 'p1', userId: 'ana', name: 'Tor', species: 'dog', photoKey: 'tor.webp' },
      { id: 'p2', userId: 'ana', name: 'Mia', species: 'cat' },
    ]);
    await db.insert(galleryPhoto).values({
      id: 'g',
      userId: 'vera',
      position: 0,
      photoKey: 'patio.webp',
      width: 1600,
      height: 1200,
    });
    await db.insert(profileCopy).values({
      id: 'c',
      sitterId: 'vera',
      firstName: 'Vera',
      lastInitial: 'S',
      city: 'Valencia',
      description: 'Cuido perros',
      photoKey: 'reported/cara.webp',
    });
    await db
      .insert(profileCopyPhoto)
      .values({ copyId: 'c', position: 0, photoKey: 'reported/patio.webp' });
    await db.insert(booking).values({
      id: 'b',
      ownerId: 'ana',
      sitterId: 'vera',
      service: 'walks',
      fromDate: '2026-12-01',
      toDate: '2026-12-01',
      status: 'completed',
      pets: [],
      unitCents: 1500,
      totalCents: 1500,
    });
    await db.insert(dispute).values({
      bookingId: 'b',
      openedBy: 'ana',
      reason: 'other',
      description: 'No vino.',
      respondBy: new Date(),
    });
    await db
      .insert(disputePhoto)
      .values({ id: 'd', bookingId: 'b', side: 'owner', key: 'evidence/b/d.webp' });

    const keys = await new DrizzleRecordedPhotos(db).keys();

    expect([...keys].sort()).toEqual([
      'cara.webp',
      'evidence/b/d.webp',
      'patio-s.webp',
      'patio.webp',
      'reported/cara.webp',
      'reported/patio.webp',
      'tor.webp',
    ]);
  });
});

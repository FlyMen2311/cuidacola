import { z } from 'zod';
import { runMigrations } from './migrate.js';

await runMigrations(z.url().parse(process.env.DATABASE_URL));
console.log('Migrations applied');

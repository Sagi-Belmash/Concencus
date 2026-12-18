import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { createDb } from './client';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set');

const migrationsFolder = fileURLToPath(new URL('../migrations', import.meta.url));
if (!existsSync(`${migrationsFolder}/meta/_journal.json`)) {
  console.log('No migrations yet (run `pnpm db:generate` after editing the schema).');
  process.exit(0);
}

const { db, client } = createDb(url, { max: 1 });
await migrate(db, { migrationsFolder });
await client.end();
console.log('Migrations applied.');

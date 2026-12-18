import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { createDb } from './index';

const migrationsFolder = fileURLToPath(new URL('../migrations', import.meta.url));

const { db, client } = createDb(process.env.DATABASE_URL, { max: 1 });
try {
  await migrate(db, { migrationsFolder });
  console.log('migrations applied');
} finally {
  await client.end();
}

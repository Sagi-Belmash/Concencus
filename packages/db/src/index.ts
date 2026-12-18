import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

export * from './schema';
export { schema };

/** One pool per process. `max` stays small for Neon free tier. */
export function createDb(url = process.env.DATABASE_URL, opts: { max?: number } = {}) {
  if (!url) throw new Error('DATABASE_URL is not set');
  const client = postgres(url, { max: opts.max ?? 10, prepare: false });
  const db = drizzle(client, { schema });
  return { db, client };
}

export type Db = ReturnType<typeof createDb>['db'];
/** Transaction handle type, for services that take `tx`. */
export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];
export { reconcileCounters, refreshHotScores, closeEndedDebates } from './reconcile';

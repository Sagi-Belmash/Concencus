import { createDb, type Db } from '@consensus/db';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';

declare module 'fastify' {
  interface FastifyInstance {
    db: Db;
  }
}

/** Postgres via Drizzle. Connects lazily on first query. */
export const dbPlugin = fp(async (app: FastifyInstance, opts: { url: string }) => {
  const { db, client } = createDb(opts.url);
  app.decorate('db', db);
  app.addHook('onClose', async () => {
    await client.end({ timeout: 5 });
  });
});

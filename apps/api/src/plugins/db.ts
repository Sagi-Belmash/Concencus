import { createDb, type Db } from '@consensus/db';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';

declare module 'fastify' {
  interface FastifyInstance {
    db: Db;
    /** Cheap connectivity check (`select 1`) for readiness probes. */
    pingDb: () => Promise<void>;
  }
}

/** Postgres via Drizzle. Connects lazily on first query. */
export const dbPlugin = fp(async (app: FastifyInstance, opts: { url: string }) => {
  const { db, client } = createDb(opts.url);
  app.decorate('db', db);
  app.decorate('pingDb', async () => {
    await client`select 1`;
  });
  app.addHook('onClose', async () => {
    await client.end({ timeout: 5 });
  });
});

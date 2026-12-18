import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { startJobs, type JobRunner } from '../jobs/queue';

/** Starts the BullMQ queue + worker once the app is ready; closes them with the app. */
export const jobsPlugin = fp(async (app: FastifyInstance, opts: { redisUrl: string; enabled: boolean }) => {
  if (!opts.enabled) return;
  let runner: JobRunner | null = null;
  app.addHook('onReady', async () => {
    runner = startJobs({ redisUrl: opts.redisUrl, deps: { db: app.db, log: app.log, redis: app.redis } });
  });
  app.addHook('onClose', async () => {
    await runner?.close();
  });
});

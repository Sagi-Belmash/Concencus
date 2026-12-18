import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { startJobs, type JobRunner } from '../jobs/queue';
import { burstOptionsFromEnv } from '../jobs/voteBurst';

/** Starts the BullMQ queue + worker once the app is ready; closes them with the app. */
export const jobsPlugin = fp(async (app: FastifyInstance, opts: { redisUrl: string; enabled: boolean }) => {
  if (!opts.enabled) return;
  let runner: JobRunner | null = null;
  app.addHook('onReady', async () => {
    // Vote-burst thresholds are read once here, not on every run.
    const voteBurst = burstOptionsFromEnv(process.env, app.log);
    runner = startJobs({ redisUrl: opts.redisUrl, deps: { db: app.db, log: app.log, redis: app.redis, voteBurst } });
  });
  app.addHook('onClose', async () => {
    await runner?.close();
  });
});

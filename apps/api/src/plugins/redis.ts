import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { Redis } from 'ioredis';

declare module 'fastify' {
  interface FastifyInstance {
    redis: Redis;
  }
}

/** Shared Redis client (rate limits, cache, idempotency). Connects lazily. */
export const redisPlugin = fp(async (app: FastifyInstance, opts: { url: string }) => {
  // maxRetriesPerRequest: null is required by BullMQ if this client is reused there.
  const redis = new Redis(opts.url, { lazyConnect: true, maxRetriesPerRequest: null });
  redis.on('error', (err) => app.log.warn({ err }, 'redis error'));
  app.decorate('redis', redis);
  app.addHook('onClose', async () => {
    redis.disconnect();
  });
});

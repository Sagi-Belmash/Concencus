import { randomUUID } from 'node:crypto';
import cors from '@fastify/cors';
import Fastify, { type FastifyRequest } from 'fastify';
import { serializerCompiler, validatorCompiler, type ZodTypeProvider } from 'fastify-type-provider-zod';
import type { Env } from './env';
import { dbPlugin } from './plugins/db';
import { errorsPlugin } from './plugins/errors';
import { rateLimitPlugin } from './plugins/rateLimit';
import { redisPlugin } from './plugins/redis';
import { healthRoutes } from './routes/health';
import { voteRoutes } from './routes/votes';
import { getUserId } from './services/currentUser';

/** Signed-in user id or null, for rate-limit keys. */
function optionalUserId(req: FastifyRequest): string | null {
  try {
    return getUserId(req);
  } catch {
    return null;
  }
}

export async function buildApp(env: Env) {
  const app = Fastify({
    logger: env.NODE_ENV === 'test' ? false : { level: 'info' },
    // Behind Render's load balancer: req.ip comes from X-Forwarded-For (leftmost entry).
    // Render doesn't document its hop count, so we trust the whole chain: spoofable, but never
    // collapses every user onto one proxy IP. Signed-in users are keyed by user id anyway.
    trustProxy: true,
  }).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  await app.register(cors, {
    origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN.split(','),
    allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key'],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  });
  await app.register(errorsPlugin);
  await app.register(dbPlugin, { url: env.DATABASE_URL });
  await app.register(redisPlugin, { url: env.REDIS_URL });
  // TODO(C2 integration): getUserKey: (req) => req.user?.id ?? null once plugins/auth.ts lands.
  // Until then the x-user-id stub (getUserId) keys signed-in requests; anonymous falls back to IP.
  await app.register(rateLimitPlugin, {
    getUserKey: optionalUserId,
    // Tests share one IP (127.0.0.1) and maybe a local Redis: give each app its own counters.
    nameSpace: env.NODE_ENV === 'test' ? `rl:test:${randomUUID()}:` : 'rl:',
  });

  // All API routes live under /v1. Register new route files here.
  await app.register(
    async (v1) => {
      await v1.register(healthRoutes);
      await v1.register(voteRoutes);
    },
    { prefix: '/v1' },
  );

  return app;
}

export type App = Awaited<ReturnType<typeof buildApp>>;

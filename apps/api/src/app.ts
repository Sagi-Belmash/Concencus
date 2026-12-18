import { randomUUID } from 'node:crypto';
import cors from '@fastify/cors';
import Fastify, { type FastifyRequest } from 'fastify';
import { serializerCompiler, validatorCompiler, type ZodTypeProvider } from 'fastify-type-provider-zod';
import type { Env } from './env';
import { authPlugin, type AuthPluginOptions } from './plugins/auth';
import { dbPlugin } from './plugins/db';
import { errorsPlugin } from './plugins/errors';
import { idempotencyPlugin } from './plugins/idempotency';
import { jobsPlugin } from './plugins/jobs';
import { rateLimitPlugin } from './plugins/rateLimit';
import { redisPlugin } from './plugins/redis';
import { realtimePlugin } from './realtime/plugin';
import { argumentRoutes } from './routes/arguments';
import { categoryRoutes } from './routes/categories';
import { debateRoutes } from './routes/debates';
import { healthRoutes } from './routes/health';
import { tagRoutes } from './routes/tags';
import { accountRoutes } from './routes/account';
import { userRoutes } from './routes/users';
import { adminRoutes } from './routes/admin';
import { blockRoutes } from './routes/blocks';
import { reportRoutes } from './routes/reports';
import { uploadRoutes } from './routes/uploads';
import { voteRoutes } from './routes/votes';

/** Signed-in user id or null (set by authPlugin's onRequest hook). */
function optionalUserId(req: FastifyRequest): string | null {
  return req.user?.id ?? null;
}

/** `deps` lets tests swap out external services (e.g. a fake Clerk verifier). */
export type AppDeps = {
  auth?: Pick<AuthPluginOptions, 'verifyToken' | 'fetchProfile'>;
  /** WebSocket + Redis pub/sub. Default: on, except in tests. */
  realtime?: boolean;
};

export async function buildApp(env: Env, deps: AppDeps = {}) {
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
  // BullMQ queue + worker in this process (repeatables in jobs/registry.ts). Off in tests.
  await app.register(jobsPlugin, { redisUrl: env.REDIS_URL, enabled: env.NODE_ENV !== 'test' });
  await app.register(authPlugin, { secretKey: env.CLERK_SECRET_KEY, jwtKey: env.CLERK_JWT_KEY, ...deps.auth });
  // Keys are per user (req.user is set by authPlugin's onRequest hook); anonymous requests skip replay.
  await app.register(idempotencyPlugin, { getUserKey: optionalUserId });
  // Signed-in requests are keyed by user id; anonymous ones fall back to IP.
  await app.register(rateLimitPlugin, {
    getUserKey: optionalUserId,
    // Tests share one IP (127.0.0.1) and maybe a local Redis: give each app its own counters.
    nameSpace: env.NODE_ENV === 'test' ? `rl:test:${randomUUID()}:` : 'rl:',
  });
  // WebSocket /v1/ws + Redis pub/sub for live debate updates (src/realtime).
  // After rateLimitPlugin: the limiter attaches via onRoute, so routes registered before it are never limited.
  await app.register(realtimePlugin, { redisUrl: env.REDIS_URL, enabled: deps.realtime ?? env.NODE_ENV !== 'test' });

  // All API routes live under /v1. Register new route files here.
  await app.register(
    async (v1) => {
      await v1.register(healthRoutes);
      await v1.register(voteRoutes);
      await v1.register(accountRoutes);
      await v1.register(categoryRoutes);
      await v1.register(tagRoutes);
      await v1.register(debateRoutes);
      await v1.register(argumentRoutes);
      await v1.register(userRoutes);
      await v1.register(reportRoutes);
      await v1.register(blockRoutes);
      await v1.register(adminRoutes);
      await v1.register(uploadRoutes, { r2: env });
    },
    { prefix: '/v1' },
  );

  return app;
}

export type App = Awaited<ReturnType<typeof buildApp>>;

import cors from '@fastify/cors';
import Fastify from 'fastify';
import { serializerCompiler, validatorCompiler, type ZodTypeProvider } from 'fastify-type-provider-zod';
import type { Env } from './env';
import { authPlugin, type AuthPluginOptions } from './plugins/auth';
import { dbPlugin } from './plugins/db';
import { errorsPlugin } from './plugins/errors';
import { idempotencyPlugin } from './plugins/idempotency';
import { redisPlugin } from './plugins/redis';
import { healthRoutes } from './routes/health';
import { voteRoutes } from './routes/votes';

/** `deps` lets tests swap out external services (e.g. a fake Clerk verifier). */
export type AppDeps = { auth?: Pick<AuthPluginOptions, 'verifyToken' | 'fetchProfile'> };

export async function buildApp(env: Env, deps: AppDeps = {}) {
  const app = Fastify({
    logger: env.NODE_ENV === 'test' ? false : { level: 'info' },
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
  await app.register(authPlugin, { secretKey: env.CLERK_SECRET_KEY, jwtKey: env.CLERK_JWT_KEY, ...deps.auth });
  // Keys are per user (req.user is set by authPlugin's onRequest hook); anonymous requests skip replay.
  await app.register(idempotencyPlugin, { getUserKey: (req) => req.user?.id ?? null });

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

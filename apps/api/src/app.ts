import cors from '@fastify/cors';
import Fastify from 'fastify';
import { serializerCompiler, validatorCompiler, type ZodTypeProvider } from 'fastify-type-provider-zod';
import type { Env } from './env';
import { dbPlugin } from './plugins/db';
import { errorsPlugin } from './plugins/errors';
import { idempotencyPlugin } from './plugins/idempotency';
import { redisPlugin } from './plugins/redis';
import { getUserId } from './services/currentUser';
import { healthRoutes } from './routes/health';
import { voteRoutes } from './routes/votes';

export async function buildApp(env: Env) {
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
  await app.register(idempotencyPlugin, {
    // Keys are per user; anonymous requests skip replay and get the route's 401.
    getUserKey: (req) => {
      try {
        return getUserId(req);
      } catch {
        return null;
      }
    },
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

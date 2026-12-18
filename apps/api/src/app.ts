import cors from '@fastify/cors';
import Fastify from 'fastify';
import { serializerCompiler, validatorCompiler, type ZodTypeProvider } from 'fastify-type-provider-zod';
import type { Env } from './env';
import { dbPlugin } from './plugins/db';
import { errorsPlugin } from './plugins/errors';
import { jobsPlugin } from './plugins/jobs';
import { redisPlugin } from './plugins/redis';
import { healthRoutes } from './routes/health';
import { accountRoutes } from './routes/account';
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
  // BullMQ queue + worker in this process (repeatables in jobs/registry.ts). Off in tests.
  await app.register(jobsPlugin, { redisUrl: env.REDIS_URL, enabled: env.NODE_ENV !== 'test' });

  // All API routes live under /v1. Register new route files here.
  await app.register(
    async (v1) => {
      await v1.register(healthRoutes);
      await v1.register(voteRoutes);
      await v1.register(accountRoutes);
    },
    { prefix: '/v1' },
  );

  return app;
}

export type App = Awaited<ReturnType<typeof buildApp>>;

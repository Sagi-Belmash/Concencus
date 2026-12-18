import { createdIdResponseSchema, reportBodySchema } from '@consensus/shared';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { getUserId } from '../services/currentUser';
import { createReport } from '../services/reports';

/** POST /reports → 201 { id }. Rate limit: RATE_LIMITS in plugins/rateLimit.ts. */
export async function reportRoutes(fastify: FastifyInstance) {
  const app = fastify.withTypeProvider<ZodTypeProvider>();

  app.post(
    '/reports',
    { schema: { body: reportBodySchema, response: { 201: createdIdResponseSchema } } },
    async (req, reply) => {
      const res = await createReport(app.db, getUserId(req), req.body);
      return reply.status(201).send(res);
    },
  );
}

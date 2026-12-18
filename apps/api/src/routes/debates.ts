import { debateDetailSchema, feedPageSchema, feedQuerySchema, idParamsSchema } from '@consensus/shared';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { getDebate } from '../services/debateDetail';
import { listFeed } from '../services/feed';
import { getViewerId } from '../services/viewer';

/** GET /debates (feed), GET /debates/:id */
export async function debateRoutes(fastify: FastifyInstance) {
  const app = fastify.withTypeProvider<ZodTypeProvider>();

  app.get(
    '/debates',
    { schema: { querystring: feedQuerySchema, response: { 200: feedPageSchema } } },
    async (req) => listFeed(app.db, req.query, getViewerId(req)),
  );

  app.get(
    '/debates/:id',
    { schema: { params: idParamsSchema, response: { 200: debateDetailSchema } } },
    async (req) => getDebate(app.db, req.params.id, getViewerId(req)),
  );
}

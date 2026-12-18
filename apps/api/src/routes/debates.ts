import {
  createDebateBodySchema,
  debateDetailSchema,
  feedPageSchema,
  feedQuerySchema,
  idParamsSchema,
  patchDebateBodySchema,
  similarQuerySchema,
  similarResponseSchema,
} from '@consensus/shared';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { getUserId } from '../services/currentUser';
import { getDebate } from '../services/debateDetail';
import { createDebate, patchDebate } from '../services/debateWrite';
import { listFeed } from '../services/feed';
import { findSimilar } from '../services/similar';
import { getViewerId } from '../services/viewer';

/** GET/POST /debates, GET /debates/similar, GET/PATCH /debates/:id */
export async function debateRoutes(fastify: FastifyInstance) {
  const app = fastify.withTypeProvider<ZodTypeProvider>();

  app.get(
    '/debates',
    { schema: { querystring: feedQuerySchema, response: { 200: feedPageSchema } } },
    async (req) => listFeed(app.db, req.query, getViewerId(req)),
  );

  app.post(
    '/debates',
    { schema: { body: createDebateBodySchema, response: { 201: debateDetailSchema } } },
    async (req, reply) => {
      const userId = getUserId(req);
      return reply.status(201).send(await createDebate(app.db, userId, req.body));
    },
  );

  // Static path: Fastify matches it before /debates/:id.
  app.get(
    '/debates/similar',
    { schema: { querystring: similarQuerySchema, response: { 200: similarResponseSchema } } },
    async (req) => findSimilar(app.db, req.query.title, getUserId(req)),
  );

  app.get(
    '/debates/:id',
    { schema: { params: idParamsSchema, response: { 200: debateDetailSchema } } },
    async (req) => getDebate(app.db, req.params.id, getViewerId(req)),
  );

  app.patch(
    '/debates/:id',
    { schema: { params: idParamsSchema, body: patchDebateBodySchema, response: { 200: debateDetailSchema } } },
    async (req) => patchDebate(app.db, { userId: getUserId(req), debateId: req.params.id, body: req.body }),
  );
}

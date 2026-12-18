import {
  argumentSchema,
  argumentsPageSchema,
  argumentsQuerySchema,
  createArgumentBodySchema,
  createReplyBodySchema,
  idParamsSchema,
  repliesPageSchema,
  repliesQuerySchema,
} from '@consensus/shared';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { listArguments, listReplies } from '../services/arguments';
import { getUserId } from '../services/currentUser';
import { createArgument, createReply } from '../services/posting';
import { getViewerId } from '../services/viewer';

/** GET/POST /debates/:id/arguments, GET/POST /arguments/:id/replies */
export async function argumentRoutes(fastify: FastifyInstance) {
  const app = fastify.withTypeProvider<ZodTypeProvider>();

  app.get(
    '/debates/:id/arguments',
    { schema: { params: idParamsSchema, querystring: argumentsQuerySchema, response: { 200: argumentsPageSchema } } },
    async (req) => listArguments(app.db, req.params.id, req.query, getViewerId(req)),
  );

  app.post(
    '/debates/:id/arguments',
    { schema: { params: idParamsSchema, body: createArgumentBodySchema, response: { 201: argumentSchema } } },
    async (req, reply) => {
      const userId = getUserId(req);
      const post = await createArgument(app.db, { userId, debateId: req.params.id, ...req.body });
      return reply.status(201).send(post);
    },
  );

  app.get(
    '/arguments/:id/replies',
    { schema: { params: idParamsSchema, querystring: repliesQuerySchema, response: { 200: repliesPageSchema } } },
    async (req) => listReplies(app.db, req.params.id, req.query, getViewerId(req)),
  );

  app.post(
    '/arguments/:id/replies',
    { schema: { params: idParamsSchema, body: createReplyBodySchema, response: { 201: argumentSchema } } },
    async (req, reply) => {
      const userId = getUserId(req);
      const post = await createReply(app.db, { userId, parentId: req.params.id, ...req.body });
      return reply.status(201).send(post);
    },
  );
}

import { tagsQuerySchema, tagsResponseSchema } from '@consensus/shared';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { listTags } from '../services/tags';

/** GET /tags?q=&limit=: autocomplete with q, popular tags without. Public. */
export async function tagRoutes(fastify: FastifyInstance) {
  const app = fastify.withTypeProvider<ZodTypeProvider>();
  app.get(
    '/tags',
    { schema: { querystring: tagsQuerySchema, response: { 200: tagsResponseSchema } } },
    async (req) => listTags(app.db, req.query),
  );
}

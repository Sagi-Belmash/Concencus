import { categoriesResponseSchema } from '@consensus/shared';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { listCategories } from '../services/categories';

/** GET /categories */
export async function categoryRoutes(fastify: FastifyInstance) {
  const app = fastify.withTypeProvider<ZodTypeProvider>();
  app.get('/categories', { schema: { response: { 200: categoriesResponseSchema } } }, async () =>
    listCategories(app.db),
  );
}

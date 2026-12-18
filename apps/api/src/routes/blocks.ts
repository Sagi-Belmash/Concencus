import { blockResponseSchema, userIdParamsSchema } from '@consensus/shared';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { setBlock } from '../services/blockWrite';
import { getUserId } from '../services/currentUser';

/** PUT/DELETE /blocks/:userId → 200 { userId, blocked } */
export async function blockRoutes(fastify: FastifyInstance) {
  const app = fastify.withTypeProvider<ZodTypeProvider>();
  const opts = { schema: { params: userIdParamsSchema, response: { 200: blockResponseSchema } } };

  app.put('/blocks/:userId', opts, async (req) =>
    setBlock(app.db, { blockerId: getUserId(req), blockedId: req.params.userId, on: true }),
  );

  app.delete('/blocks/:userId', opts, async (req) =>
    setBlock(app.db, { blockerId: getUserId(req), blockedId: req.params.userId, on: false }),
  );
}

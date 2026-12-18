import {
  AppError,
  IDEMPOTENCY_HEADER,
  helpfulResponseSchema,
  idParamsSchema,
  mindChangeBodySchema,
  mindChangeResponseSchema,
  stanceBodySchema,
  stanceResponseSchema,
} from '@consensus/shared';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { getUserId } from '../services/currentUser';
import { changeMind } from '../services/mindChange';
import { setHelpful } from '../services/reactions';
import { castStance } from '../services/vote';

/** Generous for a UUID or any client-made key; anything longer is rejected. */
const IDEMPOTENCY_KEY_MAX_LENGTH = 200;

/**
 * Idempotency-Key must be present on vote + mind change. C2's plugin does the 24 h replay;
 * until then we only require the header.
 */
function requireIdempotencyKey(req: FastifyRequest) {
  const key = req.headers[IDEMPOTENCY_HEADER.toLowerCase()];
  if (typeof key !== 'string' || key.length === 0 || key.length > IDEMPOTENCY_KEY_MAX_LENGTH) {
    throw new AppError('VALIDATION', `${IDEMPOTENCY_HEADER} header is required`);
  }
}

/** POST /debates/:id/stance, POST /debates/:id/mind-change, PUT/DELETE /arguments/:id/reactions/helpful */
export async function voteRoutes(fastify: FastifyInstance) {
  const app = fastify.withTypeProvider<ZodTypeProvider>();

  app.post(
    '/debates/:id/stance',
    {
      config: { idempotent: true },
      schema: { params: idParamsSchema, body: stanceBodySchema, response: { 201: stanceResponseSchema } },
    },
    async (req, reply) => {
      const userId = getUserId(req);
      requireIdempotencyKey(req);
      const res = await castStance(app.db, { userId, debateId: req.params.id, side: req.body.side });
      return reply.status(201).send(res);
    },
  );

  app.post(
    '/debates/:id/mind-change',
    {
      config: { idempotent: true },
      schema: { params: idParamsSchema, body: mindChangeBodySchema, response: { 200: mindChangeResponseSchema } },
    },
    async (req) => {
      const userId = getUserId(req);
      requireIdempotencyKey(req);
      return changeMind(app.db, {
        userId,
        debateId: req.params.id,
        creditedArgumentId: req.body.creditedArgumentId,
        note: req.body.note,
      });
    },
  );

  const helpful = { schema: { params: idParamsSchema, response: { 200: helpfulResponseSchema } } };

  app.put('/arguments/:id/reactions/helpful', helpful, async (req) =>
    setHelpful(app.db, { userId: getUserId(req), argumentId: req.params.id, on: true }),
  );

  app.delete('/arguments/:id/reactions/helpful', helpful, async (req) =>
    setHelpful(app.db, { userId: getUserId(req), argumentId: req.params.id, on: false }),
  );
}

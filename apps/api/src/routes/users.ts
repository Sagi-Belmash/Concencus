import { meSchema, patchMeBodySchema, publicProfileSchema, usernameParamsSchema } from '@consensus/shared';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { getUserId } from '../services/currentUser';
import { getMe, getProfile, patchMe } from '../services/users';
import { getViewerId } from '../services/viewer';

/** GET/PATCH /me, GET /users/:username. (DELETE /me and /me/export are Dev 3's.) */
export async function userRoutes(fastify: FastifyInstance) {
  const app = fastify.withTypeProvider<ZodTypeProvider>();

  app.get('/me', { schema: { response: { 200: meSchema } } }, async (req) => getMe(app.db, getUserId(req)));

  app.patch('/me', { schema: { body: patchMeBodySchema, response: { 200: meSchema } } }, async (req) =>
    patchMe(app.db, getUserId(req), req.body),
  );

  app.get(
    '/users/:username',
    { schema: { params: usernameParamsSchema, response: { 200: publicProfileSchema } } },
    async (req) => getProfile(app.db, req.params.username, getViewerId(req)),
  );
}

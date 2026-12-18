import { uploadBodySchema, uploadResponseSchema } from '@consensus/shared';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { env } from '../env';
import { getUserId } from '../services/currentUser';
import { createUpload } from '../services/uploads';

/** POST /uploads → { uploadUrl, imageKey, expiresIn }. Client then PUTs the file to uploadUrl. */
export async function uploadRoutes(fastify: FastifyInstance) {
  const app = fastify.withTypeProvider<ZodTypeProvider>();

  app.post(
    '/uploads',
    { schema: { body: uploadBodySchema, response: { 200: uploadResponseSchema } } },
    async (req) => createUpload(env, getUserId(req), req.body),
  );
}

import { uploadBodySchema, uploadResponseSchema } from '@consensus/shared';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { getUserId } from '../services/currentUser';
import { createUpload, type R2Config } from '../services/uploads';

/** POST /uploads → { uploadUrl, imageKey, expiresIn }. Client then PUTs the file to uploadUrl. */
export async function uploadRoutes(fastify: FastifyInstance, opts: { r2: R2Config }) {
  const app = fastify.withTypeProvider<ZodTypeProvider>();

  app.post(
    '/uploads',
    { schema: { body: uploadBodySchema, response: { 200: uploadResponseSchema } } },
    async (req) => createUpload(opts.r2, getUserId(req), req.body),
  );
}

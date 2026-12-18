import {
  adminActionBodySchema,
  adminActionsPageSchema,
  adminReportsPageSchema,
  adminReportsQuerySchema,
  createdIdResponseSchema,
  paginationQuerySchema,
} from '@consensus/shared';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { requireUser } from '../plugins/auth';
import { applyAdminAction, assertModerator } from '../services/adminActions';
import { listAdminActions, listReportQueue } from '../services/adminQueue';

function requireModerator(req: FastifyRequest) {
  const user = requireUser(req);
  assertModerator(user);
  return user;
}

/** Moderation console API: report queue, audit log, actions. Moderator/admin only. */
export async function adminRoutes(fastify: FastifyInstance) {
  const app = fastify.withTypeProvider<ZodTypeProvider>();

  app.get(
    '/admin/reports',
    { schema: { querystring: adminReportsQuerySchema, response: { 200: adminReportsPageSchema } } },
    async (req) => {
      requireModerator(req);
      return listReportQueue(app.db, req.query);
    },
  );

  app.get(
    '/admin/actions',
    { schema: { querystring: paginationQuerySchema, response: { 200: adminActionsPageSchema } } },
    async (req) => {
      requireModerator(req);
      return listAdminActions(app.db, req.query);
    },
  );

  app.post(
    '/admin/actions',
    { schema: { body: adminActionBodySchema, response: { 201: createdIdResponseSchema } } },
    async (req, reply) => {
      const res = await applyAdminAction(app.db, requireModerator(req), req.body);
      return reply.status(201).send(res);
    },
  );
}

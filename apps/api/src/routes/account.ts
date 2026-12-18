import { AppError } from '@consensus/shared';
import type { FastifyInstance } from 'fastify';
import { deleteAccount } from '../services/account';
import { exportAccount } from '../services/accountExport';
import { getUserId } from '../services/currentUser';

/** DELETE /me (soft delete) and GET /me/export (JSON download). GET/PATCH /me are A3's. */
export async function accountRoutes(app: FastifyInstance) {
  app.delete('/me', async (req, reply) => {
    const userId = getUserId(req);
    const ok = await deleteAccount(app.db, userId, req.log);
    if (!ok) throw new AppError('UNAUTHENTICATED', 'Sign in to continue');
    return reply.status(204).send();
  });

  app.get('/me/export', async (req, reply) => {
    const userId = getUserId(req);
    const data = await exportAccount(app.db, userId);
    const date = data.exportedAt.slice(0, 10);
    return reply
      .header('Content-Type', 'application/json; charset=utf-8')
      .header('Content-Disposition', `attachment; filename="consensus-export-${date}.json"`)
      .header('Cache-Control', 'no-store')
      .send(JSON.stringify(data, null, 2));
  });
}

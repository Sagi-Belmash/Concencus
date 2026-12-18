import { isAppError } from '@consensus/shared';
import { sql, type AnyColumn, type SQL } from 'drizzle-orm';
import type { FastifyRequest } from 'fastify';
import { getUserId } from './currentUser';

/** Public GETs: the signed-in user's id, or null when signed out. */
export function getViewerId(req: FastifyRequest): string | null {
  try {
    return getUserId(req);
  } catch (err) {
    if (isAppError(err) && err.code === 'UNAUTHENTICATED') return null;
    throw err;
  }
}

/**
 * Reads hide content between the viewer and a user they blocked, or who blocked them
 * (both directions, same rule as A2's writes). Signed out: nothing is hidden.
 */
export function notBlockedWith(viewerId: string | null, authorId: AnyColumn): SQL {
  if (!viewerId) return sql`true`;
  return sql`not exists (
    select 1 from blocks b
    where (b.blocker_id = ${viewerId} and b.blocked_id = ${authorId})
       or (b.blocker_id = ${authorId} and b.blocked_id = ${viewerId}))`;
}

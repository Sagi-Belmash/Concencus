import { AppError } from '@consensus/shared';
import type { FastifyRequest } from 'fastify';
import { z } from 'zod';

/** Dev/test-only header until C2's Clerk plugin lands. */
export const STUB_USER_HEADER = 'x-user-id';

const uuid = z.uuid();

/** Opt-in: the header is trusted only with AUTH_STUB=1, and never in production. */
function stubEnabled() {
  return process.env.AUTH_STUB === '1' && process.env.NODE_ENV !== 'production';
}

/**
 * TEMP STUB (owner: C2 auth). Returns the signed-in user's `users.id`.
 * C2: replace the body with the id your JWT plugin puts on the request; call sites stay the same.
 * Note for C2: an id with no `users` row currently surfaces as a 500 (FK); your upsert fixes that,
 * and suspended/deleted users should be refused there too.
 */
export function getUserId(req: FastifyRequest): string {
  if (stubEnabled()) {
    const parsed = uuid.safeParse(req.headers[STUB_USER_HEADER]);
    if (parsed.success) return parsed.data;
  }
  throw new AppError('UNAUTHENTICATED', 'Sign in to continue');
}

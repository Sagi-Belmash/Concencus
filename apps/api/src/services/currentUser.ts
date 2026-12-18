import { AppError } from '@consensus/shared';
import type { FastifyRequest } from 'fastify';
import { z } from 'zod';

/** Dev/test-only header until C2's Clerk plugin lands. Ignored in production. */
export const STUB_USER_HEADER = 'x-user-id';

const uuid = z.uuid();

/**
 * TEMP STUB (owner: C2 auth). Returns the signed-in user's `users.id`.
 * C2: replace the body with the id your JWT plugin puts on the request; call sites stay the same.
 */
export function getUserId(req: FastifyRequest): string {
  if (process.env.NODE_ENV !== 'production') {
    const parsed = uuid.safeParse(req.headers[STUB_USER_HEADER]);
    if (parsed.success) return parsed.data;
  }
  throw new AppError('UNAUTHENTICATED', 'Sign in to continue');
}

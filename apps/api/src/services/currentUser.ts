import type { FastifyRequest } from 'fastify';
import { requireUser } from '../plugins/auth';

/** Dev/test-only header (AUTH_STUB=1, never in production); resolved by the auth plugin. */
export { STUB_USER_HEADER } from '../plugins/authStub';

/**
 * (owner: C2) The signed-in user's `users.id`, or 401 UNAUTHENTICATED.
 * The auth plugin sets `request.user` from the Clerk bearer token (or the dev stub header)
 * and already refused suspended (403) and deleted (401) accounts.
 */
export function getUserId(req: FastifyRequest): string {
  return requireUser(req).id;
}

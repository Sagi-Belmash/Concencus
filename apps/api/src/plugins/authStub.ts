import type { FastifyRequest } from 'fastify';
import { z } from 'zod';

/** Dev/test-only header: `x-user-id: <users.id uuid>` acts as that user. */
export const STUB_USER_HEADER = 'x-user-id';

const uuid = z.uuid();

/** Opt-in: the header is trusted only with AUTH_STUB=1, and never in production. Read per request. */
export function stubEnabled() {
  return process.env.AUTH_STUB === '1' && process.env.NODE_ENV !== 'production';
}

/** The stub user id from the request, or null when the stub is off or the header is absent/invalid. */
export function stubUserId(req: FastifyRequest): string | null {
  if (!stubEnabled()) return null;
  const parsed = uuid.safeParse(req.headers[STUB_USER_HEADER]);
  return parsed.success ? parsed.data : null;
}

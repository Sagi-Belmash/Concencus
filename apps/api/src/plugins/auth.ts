import { AppError } from '@consensus/shared';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import fp from 'fastify-plugin';
import { stubUserId } from './authStub';
import { findOrCreateUser, findUserById, type AuthUser } from './authUser';
import { clerkProfileFetcher, clerkVerifier, type FetchProfile, type VerifyToken } from './clerk';

export type { AuthUser } from './authUser';

declare module 'fastify' {
  interface FastifyRequest {
    /** Signed-in user, or null for anonymous requests. Set by the auth plugin. */
    user: AuthUser | null;
  }
}

export type AuthPluginOptions = {
  secretKey?: string;
  jwtKey?: string;
  /** Tests inject a fake; defaults to Clerk's verifyToken. `null` = reject every bearer token. */
  verifyToken?: VerifyToken | null;
  /** Tests inject a fake; defaults to Clerk's users.getUser. `null` = no profile (random username). */
  fetchProfile?: FetchProfile | null;
};

/** The signed-in user, or 401 UNAUTHENTICATED. Use in any route that needs an account. */
export function requireUser(req: FastifyRequest): AuthUser {
  if (!req.user) throw new AppError('UNAUTHENTICATED', 'Sign in to continue');
  return req.user;
}

function bearerToken(req: FastifyRequest): string | null {
  const header = req.headers.authorization;
  if (!header) return null;
  const match = /^Bearer\s+(\S+)$/i.exec(header);
  if (!match) throw new AppError('UNAUTHENTICATED', 'Malformed Authorization header');
  return match[1]!;
}

/** Suspended → 403, deleted → 401. Applied to every request that names a user. */
function assertUsable(user: AuthUser): AuthUser {
  if (user.status === 'deleted') throw new AppError('UNAUTHENTICATED', 'This account was deleted');
  if (user.status === 'suspended') throw new AppError('FORBIDDEN', 'This account is suspended');
  return user;
}

/**
 * Optional auth on every request: no token → `request.user = null` (public routes work);
 * a Clerk session JWT → the matching `users` row, created on first sign-in.
 * No cache: one indexed lookup by auth_id per authed request, so suspensions apply instantly.
 */
export const authPlugin = fp(async (app: FastifyInstance, opts: AuthPluginOptions) => {
  const verify =
    opts.verifyToken !== undefined ? opts.verifyToken : clerkVerifier({ secretKey: opts.secretKey, jwtKey: opts.jwtKey });
  const fetchProfile = opts.fetchProfile !== undefined ? opts.fetchProfile : clerkProfileFetcher(opts.secretKey);
  if (!verify) {
    app.log.warn('AUTH: no CLERK_SECRET_KEY / CLERK_JWT_KEY set; every bearer token will be rejected (401)');
  }

  app.decorateRequest('user', null);

  app.addHook('onRequest', async (req) => {
    req.user = null;
    const token = bearerToken(req);
    if (token) {
      if (!verify) throw new AppError('UNAUTHENTICATED', 'Sign-in is not configured on this server');
      let sub: string;
      try {
        ({ sub } = await verify(token));
      } catch (err) {
        req.log.info({ err }, 'auth: token rejected');
        throw new AppError('UNAUTHENTICATED', 'Session expired, sign in again');
      }
      const user = await findOrCreateUser(app.db, sub, fetchProfile, (err) =>
        req.log.warn({ err, sub }, 'auth: Clerk profile fetch failed; creating user without it'),
      );
      req.user = assertUsable(user);
      return;
    }

    const stubId = stubUserId(req);
    if (stubId) {
      const user = await findUserById(app.db, stubId);
      if (!user) throw new AppError('UNAUTHENTICATED', 'Unknown stub user');
      req.user = assertUsable(user);
    }
  });
});

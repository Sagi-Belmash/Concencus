import { AppError } from '@consensus/shared';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import fp from 'fastify-plugin';
import { stubUserId } from './authStub';
import { findOrCreateUser, findUserById, type AuthUser } from './authUser';
import { clerkProfileFetcher, clerkVerifier, type FetchProfile, type VerifyToken } from './clerk';

export type { AuthUser } from './authUser';

declare module 'fastify' {
  interface FastifyRequest {
    /** Signed-in, usable user, or null (anonymous). Set by the auth plugin. */
    user: AuthUser | null;
    /**
     * Why a presented identity was not accepted (bad/expired token, deleted, suspended).
     * The request still runs as anonymous; requireUser throws this instead of a generic 401.
     */
    authError: AppError | null;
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

/**
 * The signed-in user. Use in any route that needs an account.
 * Throws the reason the identity was refused (deleted 401, suspended 403, expired 401),
 * or 401 UNAUTHENTICATED when no identity was sent.
 */
export function requireUser(req: FastifyRequest): AuthUser {
  if (req.user) return req.user;
  throw req.authError ?? new AppError('UNAUTHENTICATED', 'Sign in to continue');
}

const MALFORMED = Symbol('malformed');

function bearerToken(req: FastifyRequest): string | null | typeof MALFORMED {
  const header = req.headers.authorization;
  if (!header) return null;
  const match = /^Bearer\s+(\S+)$/i.exec(header);
  return match ? match[1]! : MALFORMED;
}

/** Suspended → 403, deleted → 401 (raised later by requireUser); null = usable. */
function unusable(user: AuthUser): AppError | null {
  if (user.status === 'deleted') return new AppError('UNAUTHENTICATED', 'This account was deleted');
  if (user.status === 'suspended') return new AppError('FORBIDDEN', 'This account is suspended');
  return null;
}

/**
 * Optional auth on every request: no token → `request.user = null` (public routes work);
 * a Clerk session JWT → the matching `users` row, created on first sign-in.
 * An identity that can't be used (bad/expired/malformed token, deleted or suspended account)
 * never fails the request here: it runs as anonymous with `request.authError` set, so public
 * GETs still work and `requireUser` rejects with the right code on routes that need a user.
 * No cache: one indexed lookup by auth_id per authed request, so suspensions apply instantly.
 */
export const authPlugin = fp(async (app: FastifyInstance, opts: AuthPluginOptions) => {
  const verify =
    opts.verifyToken !== undefined ? opts.verifyToken : clerkVerifier({ secretKey: opts.secretKey, jwtKey: opts.jwtKey });
  const fetchProfile = opts.fetchProfile !== undefined ? opts.fetchProfile : clerkProfileFetcher(opts.secretKey);
  if (!verify) {
    app.log.warn('AUTH: no CLERK_SECRET_KEY / CLERK_JWT_KEY set; bearer tokens are ignored (requests run anonymous)');
  }

  app.decorateRequest('user', null);
  app.decorateRequest('authError', null);

  const accept = (req: FastifyRequest, user: AuthUser) => {
    const err = unusable(user);
    if (err) req.authError = err;
    else req.user = user;
  };

  app.addHook('onRequest', async (req) => {
    req.user = null;
    req.authError = null;
    const token = bearerToken(req);
    if (token === MALFORMED) {
      req.authError = new AppError('UNAUTHENTICATED', 'Malformed Authorization header');
      return;
    }
    if (token) {
      if (!verify) {
        req.authError = new AppError('UNAUTHENTICATED', 'Sign-in is not configured on this server');
        return;
      }
      let sub: string;
      try {
        ({ sub } = await verify(token));
      } catch (err) {
        req.log.info({ err }, 'auth: token rejected, continuing as anonymous');
        req.authError = new AppError('UNAUTHENTICATED', 'Session expired, sign in again');
        return;
      }
      const user = await findOrCreateUser(app.db, sub, fetchProfile, (err) =>
        req.log.warn({ err, sub }, 'auth: Clerk profile fetch failed; creating user without it'),
      );
      accept(req, user);
      return;
    }

    const stubId = stubUserId(req);
    if (stubId) {
      const user = await findUserById(app.db, stubId);
      if (!user) req.authError = new AppError('UNAUTHENTICATED', 'Unknown stub user');
      else accept(req, user);
    }
  });
});

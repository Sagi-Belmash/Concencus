import { createClerkClient, verifyToken } from '@clerk/backend';

/** The part of a verified Clerk session token we use: `sub` = Clerk user id (`users.auth_id`). */
export type VerifiedToken = { sub: string };
/** Resolves a bearer token to its claims, or throws if it is invalid/expired. */
export type VerifyToken = (token: string) => Promise<VerifiedToken>;

/** Profile fields copied into `users` on first sign-in only. */
export type ClerkProfile = { username: string | null; email: string | null; displayName: string | null };
export type FetchProfile = (authId: string) => Promise<ClerkProfile>;

export type ClerkKeys = { secretKey?: string; jwtKey?: string };

/** Env vars often carry PEM newlines as literal `\n`. */
const pem = (key: string) => key.replace(/\\n/g, '\n');

/**
 * Real Clerk verifier. With CLERK_JWT_KEY it is networkless; otherwise it fetches (and caches)
 * the JWKS with CLERK_SECRET_KEY. Returns null when no key is configured.
 */
export function clerkVerifier(keys: ClerkKeys): VerifyToken | null {
  if (!keys.secretKey && !keys.jwtKey) return null;
  const jwtKey = keys.jwtKey ? pem(keys.jwtKey) : undefined;
  return async (token) => {
    const payload = await verifyToken(token, { secretKey: keys.secretKey, jwtKey });
    if (typeof payload.sub !== 'string' || payload.sub.length === 0) throw new Error('Token has no sub');
    return { sub: payload.sub };
  };
}

/** Reads username/email/name from the Clerk Backend API. Null without a secret key. */
export function clerkProfileFetcher(secretKey: string | undefined): FetchProfile | null {
  if (!secretKey) return null;
  const clerk = createClerkClient({ secretKey });
  return async (authId) => {
    const u = await clerk.users.getUser(authId);
    return {
      username: u.username,
      email: u.primaryEmailAddress?.emailAddress ?? null,
      displayName: u.fullName,
    };
  };
}

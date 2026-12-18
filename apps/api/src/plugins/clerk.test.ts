import { generateKeyPairSync, sign, type KeyObject } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { clerkVerifier } from './clerk';

const b64url = (v: object) => Buffer.from(JSON.stringify(v)).toString('base64url');

/** Clerk's header `cat` for session tokens (@clerk/backend JWT_CATEGORY_SESSION_TOKEN). */
const SESSION_CAT = 'cl_B7d4PD111AAA';

/** Hand-signed RS256 JWT shaped like a Clerk session token. */
function jwt(privateKey: KeyObject, claims: Record<string, unknown>) {
  const head = `${b64url({ alg: 'RS256', typ: 'JWT', kid: 'test', cat: SESSION_CAT })}.${b64url(claims)}`;
  return `${head}.${sign('RSA-SHA256', Buffer.from(head), privateKey).toString('base64url')}`;
}

const keys = generateKeyPairSync('rsa', { modulusLength: 2048 });
const other = generateKeyPairSync('rsa', { modulusLength: 2048 });
// Render stores multi-line values with literal "\n": the verifier must unescape them.
const pemOneLine = keys.publicKey.export({ type: 'spki', format: 'pem' }).toString().replace(/\n/g, '\\n');
const verify = clerkVerifier({ jwtKey: pemOneLine })!;
const now = Math.floor(Date.now() / 1000);
const claims = (over: Record<string, unknown> = {}) => ({ sub: 'user_123', iat: now, nbf: now - 5, exp: now + 60, ...over });

describe('clerkVerifier (networkless, CLERK_JWT_KEY)', () => {
  it('is null without any key', () => {
    expect(clerkVerifier({})).toBeNull();
  });

  it('accepts a valid token and returns sub', async () => {
    await expect(verify(jwt(keys.privateKey, claims()))).resolves.toEqual({ sub: 'user_123' });
  });

  it('rejects an expired token', async () => {
    await expect(verify(jwt(keys.privateKey, claims({ iat: now - 600, nbf: now - 600, exp: now - 300 })))).rejects.toThrow();
  });

  it('rejects a token signed by another key', async () => {
    await expect(verify(jwt(other.privateKey, claims()))).rejects.toThrow();
  });
});

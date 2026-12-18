import { randomUUID } from 'node:crypto';
import { users, type Db } from '@consensus/db';
import { USERNAME_PATTERN } from '@consensus/shared';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp, type App } from '../src/app';
import { requireUser } from '../src/plugins/auth';
import { env } from '../src/env';
import type { ClerkProfile } from '../src/plugins/clerk';
import { STUB_USER_HEADER } from '../src/services/currentUser';
import { CONTAINER_START_TIMEOUT_MS, makeDebate, makeUser, startTestDb, type TestDb } from './testDb';

let t: TestDb;
let db: Db;
let app: App;

/** Fake Clerk: "ok:<sub>" is a valid session token for <sub>; anything else is rejected. */
const profiles = new Map<string, ClerkProfile>();
let profileCalls = 0;

beforeAll(async () => {
  t = await startTestDb();
  db = t.db;
  app = await buildApp(
    { ...env, NODE_ENV: 'test', DATABASE_URL: t.url },
    {
      auth: {
        verifyToken: async (token) => {
          if (!token.startsWith('ok:')) throw new Error('bad signature');
          return { sub: token.slice(3) };
        },
        fetchProfile: async (sub) => {
          profileCalls++;
          return profiles.get(sub) ?? { username: null, email: null, displayName: null };
        },
      },
    },
  );
  // Echo route: shows what the plugin put on the request.
  app.get('/v1/test-whoami', (req) => ({ user: req.user }));
  // Protected echo route: like any route that needs an account.
  app.get('/v1/test-me', (req) => ({ user: requireUser(req) }));
}, CONTAINER_START_TIMEOUT_MS);
afterAll(async () => {
  delete process.env.AUTH_STUB;
  await app?.close();
  await t?.stop();
});

const sub = () => `user_${randomUUID().replace(/-/g, '')}`;
const bearer = (s: string) => ({ authorization: `Bearer ok:${s}` });
const whoami = (headers: Record<string, string> = {}) => app.inject({ method: 'GET', url: '/v1/test-whoami', headers });
const me = (headers: Record<string, string> = {}) => app.inject({ method: 'GET', url: '/v1/test-me', headers });
const rowsFor = (authId: string) => db.select().from(users).where(eq(users.authId, authId));

describe('auth plugin', () => {
  it('no token → user null, public routes work', async () => {
    expect((await whoami()).json()).toEqual({ user: null });
    expect((await app.inject({ method: 'GET', url: '/v1/health' })).statusCode).toBe(200);
  });

  it('bad, expired or malformed token → anonymous on public routes, 401 on routes that need a user', async () => {
    for (const authorization of ['Bearer forged', 'Basic abc', 'garbage']) {
      const pub = await whoami({ authorization });
      expect(pub.statusCode).toBe(200);
      expect(pub.json()).toEqual({ user: null });
      const priv = await me({ authorization });
      expect(priv.statusCode).toBe(401);
      expect(priv.json()).toMatchObject({ code: 'UNAUTHENTICATED' });
    }
    expect((await me()).statusCode).toBe(401);
  });

  it('expired token still lets anonymous writes reach the route → 401, not a vote', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const res = await app.inject({
      method: 'POST',
      url: `/v1/debates/${d}/stance`,
      headers: { authorization: 'Bearer expired', 'idempotency-key': randomUUID() },
      payload: { side: 'A' },
    });
    expect(res.statusCode).toBe(401);
    expect(res.json()).toMatchObject({ code: 'UNAUTHENTICATED' });
  });

  it('first request inserts the user with Clerk profile data; later requests reuse it', async () => {
    const s = sub();
    profiles.set(s, { username: 'Ada.Lovelace!', email: 'ada@example.com', displayName: 'Ada Lovelace' });
    const before = profileCalls;
    const first = await whoami(bearer(s));
    expect(first.statusCode).toBe(200);
    expect(first.json().user).toMatchObject({ authId: s, role: 'user', status: 'active' });

    const second = await whoami(bearer(s));
    expect(second.json().user.id).toBe(first.json().user.id);
    expect(profileCalls - before).toBe(1); // profile fetched on insert only

    const rows = await rowsFor(s);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ email: 'ada@example.com', displayName: 'Ada Lovelace' });
    expect(rows[0]!.username).toMatch(USERNAME_PATTERN);
    expect(rows[0]!.username.toLowerCase()).toContain('ada_lovelace');
  });

  it('username clash (case-insensitive) gets a suffix; email local part is the fallback', async () => {
    const a = sub();
    const b = sub();
    const name = `clash${Date.now()}`;
    profiles.set(a, { username: null, email: `${name}@one.test`, displayName: null });
    profiles.set(b, { username: name.toUpperCase(), email: null, displayName: null });
    await whoami(bearer(a));
    await whoami(bearer(b));
    const [ua] = await rowsFor(a);
    const [ub] = await rowsFor(b);
    expect(ua!.username).toBe(name);
    expect(ub!.username.toLowerCase()).toMatch(new RegExp(`^${name}_[0-9a-f]{4}$`));
    expect(ub!.username).toMatch(USERNAME_PATTERN);
  });

  it('no profile at all → still a valid username', async () => {
    const s = sub();
    await whoami(bearer(s));
    const [row] = await rowsFor(s);
    expect(row!.username).toMatch(USERNAME_PATTERN);
  });

  it('concurrent first requests create exactly one row', async () => {
    const s = sub();
    const res = await Promise.all(Array.from({ length: 8 }, () => whoami(bearer(s))));
    expect(res.every((r) => r.statusCode === 200)).toBe(true);
    expect(new Set(res.map((r) => r.json().user.id)).size).toBe(1);
    expect(await rowsFor(s)).toHaveLength(1);
  });

  it('suspended → 403 FORBIDDEN; deleted → 401 on user routes; both read public routes anonymously', async () => {
    const s = sub();
    await whoami(bearer(s));
    await db.update(users).set({ status: 'suspended' }).where(eq(users.authId, s));
    const suspended = await me(bearer(s));
    expect(suspended.statusCode).toBe(403);
    expect(suspended.json()).toMatchObject({ code: 'FORBIDDEN' });
    expect((await whoami(bearer(s))).json()).toEqual({ user: null });

    await db.update(users).set({ status: 'active', deletedAt: new Date() }).where(eq(users.authId, s));
    const deleted = await me(bearer(s));
    expect(deleted.statusCode).toBe(401);
    expect(deleted.json()).toMatchObject({ code: 'UNAUTHENTICATED', message: 'This account was deleted' });
    const pub = await whoami(bearer(s));
    expect(pub.statusCode).toBe(200);
    expect(pub.json()).toEqual({ user: null });
  });

  it('end to end: bearer token can vote via A2 stance route', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const res = await app.inject({
      method: 'POST',
      url: `/v1/debates/${d}/stance`,
      headers: { ...bearer(sub()), 'idempotency-key': randomUUID() },
      payload: { side: 'A' },
    });
    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({ myStance: 'A', counts: { votesA: 1 } });
  });
});

describe('AUTH_STUB x-user-id', () => {
  it('sets request.user in test env with AUTH_STUB=1', async () => {
    const u = await makeUser(db);
    process.env.AUTH_STUB = '1';
    try {
      expect((await whoami({ [STUB_USER_HEADER]: u })).json().user).toMatchObject({ id: u, status: 'active' });
      expect((await me({ [STUB_USER_HEADER]: randomUUID() })).statusCode).toBe(401);
      expect((await whoami({ [STUB_USER_HEADER]: randomUUID() })).json()).toEqual({ user: null });
      await db.update(users).set({ status: 'suspended' }).where(eq(users.id, u));
      expect((await me({ [STUB_USER_HEADER]: u })).statusCode).toBe(403);
    } finally {
      delete process.env.AUTH_STUB;
    }
  });

  it('is ignored when NODE_ENV=production', async () => {
    const u = await makeUser(db);
    const prev = process.env.NODE_ENV;
    process.env.AUTH_STUB = '1';
    process.env.NODE_ENV = 'production';
    try {
      expect((await whoami({ [STUB_USER_HEADER]: u })).json()).toEqual({ user: null });
    } finally {
      process.env.NODE_ENV = prev;
      delete process.env.AUTH_STUB;
    }
  });
});

describe('no Clerk keys configured', () => {
  it('treats every bearer token as anonymous: public routes work, user routes 401', async () => {
    const bare = await buildApp(
      { ...env, NODE_ENV: 'test', DATABASE_URL: t.url, CLERK_SECRET_KEY: undefined, CLERK_JWT_KEY: undefined },
    );
    try {
      const authed = await bare.inject({ method: 'GET', url: '/v1/health', headers: bearer(sub()) });
      expect(authed.statusCode).toBe(200);
      const d = await makeDebate(db, await makeUser(db));
      const write = await bare.inject({
        method: 'POST',
        url: `/v1/debates/${d}/stance`,
        headers: { ...bearer(sub()), 'idempotency-key': randomUUID() },
        payload: { side: 'A' },
      });
      expect(write.statusCode).toBe(401);
      expect((await bare.inject({ method: 'GET', url: '/v1/health' })).statusCode).toBe(200);
    } finally {
      await bare.close();
    }
  });
});

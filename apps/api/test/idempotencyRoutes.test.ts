import { randomUUID } from 'node:crypto';
import { debates, type Db } from '@consensus/db';
import { RedisContainer, type StartedRedisContainer } from '@testcontainers/redis';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp, type App } from '../src/app';
import { env } from '../src/env';
import { REPLAYED_HEADER } from '../src/plugins/idempotency';
import { STUB_USER_HEADER } from '../src/services/currentUser';
import { CONTAINER_START_TIMEOUT_MS, makeArgument, makeDebate, makeUser, makeVoter, startTestDb, type TestDb } from './testDb';

let t: TestDb;
let redis: StartedRedisContainer;
let db: Db;
let app: App;

beforeAll(async () => {
  process.env.AUTH_STUB = '1';
  [t, redis] = await Promise.all([startTestDb(), new RedisContainer('redis:7-alpine').start()]);
  db = t.db;
  app = await buildApp({ ...env, NODE_ENV: 'test', DATABASE_URL: t.url, REDIS_URL: redis.getConnectionUrl() });
}, CONTAINER_START_TIMEOUT_MS);
afterAll(async () => {
  delete process.env.AUTH_STUB;
  await app?.close();
  await t?.stop();
  await redis?.stop();
});

const votes = async (debateId: string) => {
  const [d] = await db
    .select({ a: debates.votesA, b: debates.votesB, toA: debates.changesToA, toB: debates.changesToB })
    .from(debates)
    .where(eq(debates.id, debateId));
  return d!;
};

describe('Idempotency-Key on vote routes', () => {
  it('POST /stance replay returns the same 201 body and does not double-count', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const u = await makeUser(db);
    const headers = { [STUB_USER_HEADER]: u, 'idempotency-key': randomUUID() };
    const url = `/v1/debates/${d}/stance`;

    const first = await app.inject({ method: 'POST', url, headers, payload: { side: 'A' } });
    expect(first.statusCode).toBe(201);
    const again = await app.inject({ method: 'POST', url, headers, payload: { side: 'A' } });
    expect(again.statusCode).toBe(201);
    expect(again.headers[REPLAYED_HEADER.toLowerCase()]).toBe('true');
    expect(again.json()).toEqual(first.json());
    expect(await votes(d)).toMatchObject({ a: 1, b: 0 });

    // A new key is a new request: the server rule (first vote is permanent) still applies.
    const fresh = await app.inject({
      method: 'POST',
      url,
      headers: { ...headers, 'idempotency-key': randomUUID() },
      payload: { side: 'A' },
    });
    expect(fresh.json()).toMatchObject({ code: 'ALREADY_VOTED' });
  });

  it('POST /mind-change replay returns the same body and flips once', async () => {
    const author = await makeUser(db);
    const d = await makeDebate(db, author);
    const writer = await makeVoter(db, d, 'B');
    const arg = await makeArgument(db, { debateId: d, authorId: writer, side: 'B' });
    const u = await makeVoter(db, d, 'A');
    const headers = { [STUB_USER_HEADER]: u, 'idempotency-key': randomUUID() };
    const url = `/v1/debates/${d}/mind-change`;
    const payload = { creditedArgumentId: arg };

    const first = await app.inject({ method: 'POST', url, headers, payload });
    expect(first.statusCode).toBe(200);
    const again = await app.inject({ method: 'POST', url, headers, payload });
    expect(again.statusCode).toBe(200);
    expect(again.headers[REPLAYED_HEADER.toLowerCase()]).toBe('true');
    expect(again.body).toBe(first.body);
    expect(await votes(d)).toMatchObject({ a: 0, b: 2, toB: 1 });
  });

  it('concurrent duplicate stance → exactly one vote counted', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const u = await makeUser(db);
    const headers = { [STUB_USER_HEADER]: u, 'idempotency-key': randomUUID() };
    const req = () => app.inject({ method: 'POST', url: `/v1/debates/${d}/stance`, headers, payload: { side: 'B' } });
    const res = await Promise.all([req(), req()]);
    const statuses = res.map((r) => r.statusCode).sort();
    // Either the duplicate hit the in-flight claim (409) or arrived after and was replayed (201).
    expect([[201, 201], [201, 409]]).toContainEqual(statuses);
    expect(res.filter((r) => r.statusCode === 409 && r.json().code === 'ALREADY_VOTED')).toHaveLength(0);
    expect(await votes(d)).toMatchObject({ a: 0, b: 1 });
  });

  it('same key with a different body → 422 VALIDATION, no vote', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const other = await makeDebate(db, await makeUser(db));
    const u = await makeUser(db);
    const headers = { [STUB_USER_HEADER]: u, 'idempotency-key': randomUUID() };
    await app.inject({ method: 'POST', url: `/v1/debates/${d}/stance`, headers, payload: { side: 'A' } });
    const res = await app.inject({ method: 'POST', url: `/v1/debates/${other}/stance`, headers, payload: { side: 'A' } });
    expect(res.statusCode).toBe(422);
    expect(res.json()).toMatchObject({ code: 'VALIDATION' });
    expect(await votes(other)).toMatchObject({ a: 0, b: 0 });
  });

  it('two users with the same key + body both vote; no cross-user replay', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const [u1, u2] = [await makeUser(db), await makeUser(db)];
    const key = randomUUID();
    const url = `/v1/debates/${d}/stance`;
    const a = await app.inject({ method: 'POST', url, headers: { [STUB_USER_HEADER]: u1, 'idempotency-key': key }, payload: { side: 'A' } });
    const b = await app.inject({ method: 'POST', url, headers: { [STUB_USER_HEADER]: u2, 'idempotency-key': key }, payload: { side: 'A' } });
    expect([a.statusCode, b.statusCode]).toEqual([201, 201]);
    expect(b.headers[REPLAYED_HEADER.toLowerCase()]).toBeUndefined();
    expect(await votes(d)).toMatchObject({ a: 2, b: 0 });
  });

  it('anonymous request with a key → 401 every time, nothing cached', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const key = randomUUID();
    const req = () =>
      app.inject({ method: 'POST', url: `/v1/debates/${d}/stance`, headers: { 'idempotency-key': key }, payload: { side: 'A' } });
    for (const res of [await req(), await req()]) {
      expect(res.statusCode).toBe(401);
      expect(res.json()).toMatchObject({ code: 'UNAUTHENTICATED' });
      expect(res.headers[REPLAYED_HEADER.toLowerCase()]).toBeUndefined();
    }
    expect(await app.redis.keys(`idem:*${key}`)).toEqual([]);
  });

  it('missing header still → VALIDATION from the route', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const u = await makeUser(db);
    const res = await app.inject({
      method: 'POST',
      url: `/v1/debates/${d}/stance`,
      headers: { [STUB_USER_HEADER]: u },
      payload: { side: 'A' },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toMatchObject({ code: 'VALIDATION' });
  });
});

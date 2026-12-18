import { randomUUID } from 'node:crypto';
import { type Db } from '@consensus/db';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp, type App } from '../src/app';
import { STUB_USER_HEADER } from '../src/services/currentUser';
import { env } from '../src/env';
import { makeArgument, makeDebate, makeUser, makeVoter, startTestDb, type TestDb } from './testDb';

let t: TestDb;
let db: Db;
let app: App;

beforeAll(async () => {
  t = await startTestDb();
  db = t.db;
  app = await buildApp({ ...env, NODE_ENV: 'test', DATABASE_URL: t.url });
}, 180_000);
afterAll(async () => {
  await app?.close();
  await t?.stop();
});

const headers = (userId: string, idem = true) => ({
  [STUB_USER_HEADER]: userId,
  ...(idem ? { 'idempotency-key': randomUUID() } : {}),
});

describe('vote routes', () => {
  it('POST /stance → 201, second → 409 ALREADY_VOTED', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const u = await makeUser(db);
    const url = `/v1/debates/${d}/stance`;
    const first = await app.inject({ method: 'POST', url, headers: headers(u), payload: { side: 'B' } });
    expect(first.statusCode).toBe(201);
    expect(first.json()).toMatchObject({ debateId: d, myStance: 'B', counts: { votesB: 1 } });

    const again = await app.inject({ method: 'POST', url, headers: headers(u), payload: { side: 'A' } });
    expect(again.statusCode).toBe(409);
    expect(again.json()).toMatchObject({ code: 'ALREADY_VOTED' });
  });

  it('rejects missing user, missing Idempotency-Key, and client-sent counts', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const u = await makeUser(db);
    const url = `/v1/debates/${d}/stance`;
    const noUser = await app.inject({ method: 'POST', url, payload: { side: 'A' } });
    expect(noUser.json()).toMatchObject({ code: 'UNAUTHENTICATED' });
    const noKey = await app.inject({ method: 'POST', url, headers: headers(u, false), payload: { side: 'A' } });
    expect(noKey.json()).toMatchObject({ code: 'VALIDATION' });
    const extra = await app.inject({
      method: 'POST',
      url,
      headers: headers(u),
      payload: { side: 'A', votesA: 999 },
    });
    expect(extra.statusCode).toBe(400);
  });

  it('POST /mind-change → 200 with new counts; cooldown → 429 with retryAt', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const authorB = await makeVoter(db, d, 'B');
    const argB = await makeArgument(db, { debateId: d, authorId: authorB, side: 'B' });
    const voterA = await makeVoter(db, d, 'A');
    const argA = await makeArgument(db, { debateId: d, authorId: voterA, side: 'A' });
    const me = await makeVoter(db, d, 'A');
    const url = `/v1/debates/${d}/mind-change`;

    const res = await app.inject({
      method: 'POST',
      url,
      headers: headers(me),
      payload: { creditedArgumentId: argB, note: '  ' },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ fromSide: 'A', myStance: 'B', creditedPersuadedCount: 1 });

    const cool = await app.inject({ method: 'POST', url, headers: headers(me), payload: { creditedArgumentId: argA } });
    expect(cool.statusCode).toBe(429);
    expect(cool.json()).toMatchObject({ code: 'COOLDOWN_ACTIVE', details: { retryAt: expect.any(String) } });
  });

  it('PUT/DELETE helpful', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const author = await makeVoter(db, d, 'A');
    const arg = await makeArgument(db, { debateId: d, authorId: author, side: 'A' });
    const u = await makeUser(db);
    const url = `/v1/arguments/${arg}/reactions/helpful`;
    const put = await app.inject({ method: 'PUT', url, headers: headers(u, false) });
    expect(put.json()).toEqual({ argumentId: arg, helpfulCount: 1, markedHelpful: true });
    const del = await app.inject({ method: 'DELETE', url, headers: headers(u, false) });
    expect(del.json()).toEqual({ argumentId: arg, helpfulCount: 0, markedHelpful: false });
  });
});

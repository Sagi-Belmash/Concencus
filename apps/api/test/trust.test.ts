import { randomUUID } from 'node:crypto';
import { blocks, reports, users, type Db } from '@consensus/db';
import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp, type App } from '../src/app';
import { env } from '../src/env';
import { STUB_USER_HEADER } from '../src/services/currentUser';
import {
  CONTAINER_START_TIMEOUT_MS,
  makeArgument,
  makeDebate,
  makeReply,
  makeUser,
  makeVoter,
  startTestDb,
  type TestDb,
} from './testDb';

let t: TestDb;
let db: Db;
let app: App;

beforeAll(async () => {
  process.env.AUTH_STUB = '1';
  t = await startTestDb();
  db = t.db;
  app = await buildApp({ ...env, NODE_ENV: 'test', DATABASE_URL: t.url });
}, CONTAINER_START_TIMEOUT_MS);
afterAll(async () => {
  delete process.env.AUTH_STUB;
  await app?.close();
  await t?.stop();
});

const as = (userId: string) => ({ [STUB_USER_HEADER]: userId });

async function postReport(userId: string | null, payload: Record<string, unknown>) {
  return app.inject({ method: 'POST', url: '/v1/reports', headers: userId ? as(userId) : {}, payload });
}

describe('POST /reports', () => {
  it('201 for every target type; a repeat by the same user returns the same id', async () => {
    const author = await makeUser(db);
    const d = await makeDebate(db, author);
    const voter = await makeVoter(db, d, 'A');
    const arg = await makeArgument(db, { debateId: d, authorId: voter, side: 'A' });
    const rep = await makeReply(db, { debateId: d, parentId: arg, authorId: voter, side: 'A' });
    const me = await makeUser(db);

    const targets = [
      ['debate', d],
      ['argument', arg],
      ['reply', rep],
      ['user', author],
    ] as const;
    for (const [targetType, targetId] of targets) {
      const res = await postReport(me, { targetType, targetId, reason: 'spam' });
      expect(res.statusCode).toBe(201);
      const again = await postReport(me, { targetType, targetId, reason: 'still spam' });
      expect(again.json()).toEqual(res.json());
    }
    const rows = await db.select().from(reports).where(eq(reports.reporterId, me));
    expect(rows).toHaveLength(4);
    expect(rows.every((r) => r.status === 'open')).toBe(true);
  });

  it('404 for unknown targets and the wrong kind (argument id sent as reply)', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const voter = await makeVoter(db, d, 'A');
    const arg = await makeArgument(db, { debateId: d, authorId: voter, side: 'A' });
    const me = await makeUser(db);
    for (const [targetType, targetId] of [
      ['debate', randomUUID()],
      ['reply', arg],
      ['user', randomUUID()],
    ]) {
      const res = await postReport(me, { targetType, targetId, reason: 'x' });
      expect(res.json()).toMatchObject({ code: 'NOT_FOUND' });
    }
  });

  it('401 anonymous, 400 bad body, 400 reporting yourself', async () => {
    const me = await makeUser(db);
    expect((await postReport(null, { targetType: 'user', targetId: me, reason: 'x' })).statusCode).toBe(401);
    expect((await postReport(me, { targetType: 'post', targetId: me, reason: 'x' })).statusCode).toBe(400);
    expect((await postReport(me, { targetType: 'user', targetId: me, reason: '   ' })).statusCode).toBe(400);
    const self = await postReport(me, { targetType: 'user', targetId: me, reason: 'x' });
    expect(self.json()).toMatchObject({ code: 'VALIDATION' });
  });
});

describe('PUT/DELETE /blocks/:userId', () => {
  const isBlocked = async (a: string, b: string) =>
    (await db.select().from(blocks).where(and(eq(blocks.blockerId, a), eq(blocks.blockedId, b)))).length === 1;

  it('block and unblock are idempotent', async () => {
    const me = await makeUser(db);
    const other = await makeUser(db);
    const url = `/v1/blocks/${other}`;
    for (let i = 0; i < 2; i++) {
      const res = await app.inject({ method: 'PUT', url, headers: as(me) });
      expect(res.statusCode).toBe(200);
      expect(res.json()).toEqual({ userId: other, blocked: true });
    }
    expect(await isBlocked(me, other)).toBe(true);
    for (let i = 0; i < 2; i++) {
      const res = await app.inject({ method: 'DELETE', url, headers: as(me) });
      expect(res.json()).toEqual({ userId: other, blocked: false });
    }
    expect(await isBlocked(me, other)).toBe(false);
  });

  it('400 self, 404 unknown user, 401 anonymous, 400 bad id', async () => {
    const me = await makeUser(db);
    const self = await app.inject({ method: 'PUT', url: `/v1/blocks/${me}`, headers: as(me) });
    expect(self.json()).toMatchObject({ code: 'VALIDATION' });
    const unknown = await app.inject({ method: 'PUT', url: `/v1/blocks/${randomUUID()}`, headers: as(me) });
    expect(unknown.json()).toMatchObject({ code: 'NOT_FOUND' });
    const anon = await app.inject({ method: 'PUT', url: `/v1/blocks/${randomUUID()}` });
    expect(anon.statusCode).toBe(401);
    const bad = await app.inject({ method: 'PUT', url: '/v1/blocks/nope', headers: as(me) });
    expect(bad.statusCode).toBe(400);
  });

  it('404 when blocking a deleted account; unblocking still works', async () => {
    const me = await makeUser(db);
    const gone = await makeUser(db);
    await db.update(users).set({ status: 'deleted', deletedAt: new Date() }).where(eq(users.id, gone));
    const url = `/v1/blocks/${gone}`;
    const put = await app.inject({ method: 'PUT', url, headers: as(me) });
    expect(put.json()).toMatchObject({ code: 'NOT_FOUND' });
    expect(await isBlocked(me, gone)).toBe(false);
    const del = await app.inject({ method: 'DELETE', url, headers: as(me) });
    expect(del.statusCode).toBe(200);
    expect(del.json()).toEqual({ userId: gone, blocked: false });
  });
});

describe('POST /uploads', () => {
  it('401 anonymous, 400 for non-images and files over the cap', async () => {
    const me = await makeUser(db);
    const anon = await app.inject({ method: 'POST', url: '/v1/uploads', payload: { contentType: 'image/png', contentLength: 10 } });
    expect(anon.statusCode).toBe(401);
    for (const payload of [
      { contentType: 'image/gif', contentLength: 10 },
      { contentType: 'image/png', contentLength: 50 * 1024 * 1024 },
      { contentType: 'image/png' },
    ]) {
      const res = await app.inject({ method: 'POST', url: '/v1/uploads', headers: as(me), payload });
      expect(res.statusCode).toBe(400);
    }
  });
});

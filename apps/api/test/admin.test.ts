import { argumentsTable, debates, moderationActions, reconcileCounters, reports, users, type Db } from '@consensus/db';
import { eq } from 'drizzle-orm';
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
let mod: string;

beforeAll(async () => {
  process.env.AUTH_STUB = '1';
  t = await startTestDb();
  db = t.db;
  app = await buildApp({ ...env, NODE_ENV: 'test', DATABASE_URL: t.url });
  mod = await makeUserWithRole('moderator');
}, CONTAINER_START_TIMEOUT_MS);
afterAll(async () => {
  delete process.env.AUTH_STUB;
  await app?.close();
  await t?.stop();
});

async function makeUserWithRole(role: 'moderator' | 'admin') {
  const id = await makeUser(db);
  await db.update(users).set({ role }).where(eq(users.id, id));
  return id;
}

const as = (userId: string) => ({ [STUB_USER_HEADER]: userId });

function act(by: string, payload: Record<string, unknown>) {
  return app.inject({ method: 'POST', url: '/v1/admin/actions', headers: as(by), payload: { reason: 'r', ...payload } });
}

const debateStatus = async (id: string) =>
  (await db.select({ s: debates.status }).from(debates).where(eq(debates.id, id)))[0]?.s;
const postStatus = async (id: string) =>
  (await db.select({ s: argumentsTable.status }).from(argumentsTable).where(eq(argumentsTable.id, id)))[0]?.s;
const imageStatus = async (id: string) =>
  (await db.select({ s: argumentsTable.imageStatus }).from(argumentsTable).where(eq(argumentsTable.id, id)))[0]?.s;
const logCount = async (targetId: string) =>
  (await db.select().from(moderationActions).where(eq(moderationActions.targetId, targetId))).length;

async function report(reporter: string, targetType: string, targetId: string) {
  const res = await app.inject({
    method: 'POST',
    url: '/v1/reports',
    headers: as(reporter),
    payload: { targetType, targetId, reason: 'bad' },
  });
  return (res.json() as { id: string }).id;
}

describe('admin access', () => {
  it('403 for normal users, 401 anonymous', async () => {
    const u = await makeUser(db);
    for (const [method, url] of [
      ['GET', '/v1/admin/reports'],
      ['GET', '/v1/admin/actions'],
    ] as const) {
      expect((await app.inject({ method, url, headers: as(u) })).json()).toMatchObject({ code: 'FORBIDDEN' });
      expect((await app.inject({ method, url })).statusCode).toBe(401);
    }
    const d = await makeDebate(db, u);
    expect((await act(u, { action: 'hide', targetType: 'debate', targetId: d })).statusCode).toBe(403);
    expect(await debateStatus(d)).toBe('open');
  });
});

describe('debate actions', () => {
  it('hide → removed, restore → open; lock/unlock; each success logs one row', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const steps: [string, string][] = [
      ['hide', 'removed'],
      ['restore', 'open'],
      ['lock', 'locked'],
      ['unlock', 'open'],
    ];
    for (const [action, status] of steps) {
      expect((await act(mod, { action, targetType: 'debate', targetId: d })).statusCode).toBe(201);
      expect(await debateStatus(d)).toBe(status);
    }
    expect(await logCount(d)).toBe(4);

    const again = await act(mod, { action: 'unlock', targetType: 'debate', targetId: d });
    expect(again.json()).toMatchObject({ code: 'VALIDATION' });
    expect(await logCount(d)).toBe(4);
  });

  it('restore after the end date gives closed; wrong action/target pairs are refused', async () => {
    const d = await makeDebate(db, await makeUser(db), { endsAt: new Date(Date.now() - 1000) });
    await act(mod, { action: 'hide', targetType: 'debate', targetId: d });
    await act(mod, { action: 'restore', targetType: 'debate', targetId: d });
    expect(await debateStatus(d)).toBe('closed');
    const bad = await act(mod, { action: 'suspend', targetType: 'debate', targetId: d });
    expect(bad.json()).toMatchObject({ code: 'VALIDATION' });
  });

  it('a locked debate must be unlocked before it can be hidden', async () => {
    const d = await makeDebate(db, await makeUser(db));
    await act(mod, { action: 'lock', targetType: 'debate', targetId: d });
    const refused = await act(mod, { action: 'hide', targetType: 'debate', targetId: d });
    expect(refused.statusCode).toBe(400);
    expect(await debateStatus(d)).toBe('locked');
    for (const action of ['unlock', 'hide', 'restore']) {
      expect((await act(mod, { action, targetType: 'debate', targetId: d })).statusCode).toBe(201);
    }
    expect(await debateStatus(d)).toBe('open');
  });
});

describe('post actions', () => {
  it('hide/restore an argument and a reply keeps counters exact', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const v = await makeVoter(db, d, 'A');
    const arg = await makeArgument(db, { debateId: d, authorId: v, side: 'A' });
    const rep = await makeReply(db, { debateId: d, parentId: arg, authorId: v, side: 'A' });

    expect((await act(mod, { action: 'hide', targetType: 'reply', targetId: rep })).statusCode).toBe(201);
    expect((await act(mod, { action: 'hide', targetType: 'argument', targetId: arg })).statusCode).toBe(201);
    expect([await postStatus(arg), await postStatus(rep)]).toEqual(['hidden', 'hidden']);
    expect(await reconcileCounters(db)).toEqual({ debates: [], arguments: [], users: [] });

    await act(mod, { action: 'restore', targetType: 'reply', targetId: rep });
    expect(await postStatus(rep)).toBe('visible');
    expect(await reconcileCounters(db)).toEqual({ debates: [], arguments: [], users: [] });

    const wrongKind = await act(mod, { action: 'hide', targetType: 'reply', targetId: arg });
    expect(wrongKind.json()).toMatchObject({ code: 'NOT_FOUND' });
  });

  it('hiding a post hides its image; restore shows it again; no image stays null', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const v = await makeVoter(db, d, 'A');
    const withImg = await makeArgument(db, { debateId: d, authorId: v, side: 'A' });
    const plain = await makeArgument(db, { debateId: d, authorId: v, side: 'A' });
    await db
      .update(argumentsTable)
      .set({ imageKey: `uploads/${v}/x.jpg`, imageStatus: 'ok' })
      .where(eq(argumentsTable.id, withImg));

    for (const id of [withImg, plain]) await act(mod, { action: 'hide', targetType: 'argument', targetId: id });
    expect([await imageStatus(withImg), await imageStatus(plain)]).toEqual(['hidden', null]);
    for (const id of [withImg, plain]) await act(mod, { action: 'restore', targetType: 'argument', targetId: id });
    expect([await imageStatus(withImg), await imageStatus(plain)]).toEqual(['ok', null]);
  });

  it('restore keeps the image hidden when the author deleted their account', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const v = await makeVoter(db, d, 'A');
    const arg = await makeArgument(db, { debateId: d, authorId: v, side: 'A' });
    await db
      .update(argumentsTable)
      .set({ imageKey: `uploads/${v}/y.jpg`, imageStatus: 'ok' })
      .where(eq(argumentsTable.id, arg));
    await act(mod, { action: 'hide', targetType: 'argument', targetId: arg });
    await db.update(users).set({ deletedAt: new Date(), status: 'deleted' }).where(eq(users.id, v));
    await act(mod, { action: 'restore', targetType: 'argument', targetId: arg });
    expect(await postStatus(arg)).toBe('visible');
    expect(await imageStatus(arg)).toBe('hidden');
  });
});

describe('user actions', () => {
  it('suspend blocks the user at once; unsuspend lets them back', async () => {
    const u = await makeUser(db);
    await act(mod, { action: 'suspend', targetType: 'user', targetId: u });
    const me = await app.inject({ method: 'PUT', url: `/v1/blocks/${mod}`, headers: as(u) });
    expect(me.json()).toMatchObject({ code: 'FORBIDDEN' });
    await act(mod, { action: 'unsuspend', targetType: 'user', targetId: u });
    expect((await app.inject({ method: 'PUT', url: `/v1/blocks/${mod}`, headers: as(u) })).statusCode).toBe(200);
  });

  it('nobody suspends themselves or an admin; only admins suspend moderators', async () => {
    const admin = await makeUserWithRole('admin');
    const otherMod = await makeUserWithRole('moderator');
    expect((await act(mod, { action: 'suspend', targetType: 'user', targetId: mod })).statusCode).toBe(400);
    expect((await act(mod, { action: 'suspend', targetType: 'user', targetId: admin })).statusCode).toBe(403);
    expect((await act(mod, { action: 'suspend', targetType: 'user', targetId: otherMod })).statusCode).toBe(403);
    expect((await act(admin, { action: 'suspend', targetType: 'user', targetId: otherMod })).statusCode).toBe(201);
  });
});

describe('report queue', () => {
  it('groups per target, most reported first, pages, and resolves on action', async () => {
    const owner = await makeUser(db);
    const busy = await makeDebate(db, owner);
    const quiet = await makeDebate(db, owner);
    const [r1, r2, r3] = [await makeUser(db), await makeUser(db), await makeUser(db)];
    await report(r1, 'debate', busy);
    const newest = await report(r2, 'debate', busy);
    const quietId = await report(r3, 'debate', quiet);

    const first = await app.inject({ method: 'GET', url: '/v1/admin/reports?limit=1', headers: as(mod) });
    const page1 = first.json() as { items: { id: string; reportCount: number; targetId: string }[]; nextCursor: string };
    expect(page1.items).toEqual([expect.objectContaining({ id: newest, targetId: busy, reportCount: 2 })]);
    const next = `/v1/admin/reports?limit=50&cursor=${page1.nextCursor}`;
    const page2 = (await app.inject({ method: 'GET', url: next, headers: as(mod) })).json() as {
      items: { targetId: string }[];
    };
    expect(page2.items.map((i) => i.targetId)).toContain(quiet);
    expect(page2.items.map((i) => i.targetId)).not.toContain(busy);

    // Action on one report resolves every open report on that target.
    await act(mod, { action: 'lock', targetType: 'debate', targetId: busy, reportId: newest });
    const busyReports = await db.select().from(reports).where(eq(reports.targetId, busy));
    expect(busyReports.map((r) => r.status)).toEqual(['actioned', 'actioned']);

    expect((await act(mod, { action: 'dismiss', targetType: 'debate', targetId: quiet })).statusCode).toBe(400);
    const mismatch = await act(mod, { action: 'dismiss', targetType: 'debate', targetId: busy, reportId: quietId });
    expect(mismatch.statusCode).toBe(400);
    await act(mod, { action: 'dismiss', targetType: 'debate', targetId: quiet, reportId: quietId });
    expect(await debateStatus(quiet)).toBe('open');
    const [q] = await db.select().from(reports).where(eq(reports.id, quietId));
    expect(q).toMatchObject({ status: 'dismissed', resolvedBy: mod });
  });

  it('dismissing already-resolved reports is refused and not logged', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const r = await report(await makeUser(db), 'debate', d);
    const payload = { action: 'dismiss', targetType: 'debate', targetId: d, reportId: r };
    expect((await act(mod, payload)).statusCode).toBe(201);
    const again = await act(mod, payload);
    expect(again.statusCode).toBe(400);
    expect(again.json()).toMatchObject({ code: 'VALIDATION' });
    const logs = await db.select().from(moderationActions).where(eq(moderationActions.targetId, d));
    expect(logs.map((l) => l.action)).toEqual(['dismiss']);
  });

  it('audit log lists newest first with the moderator', async () => {
    const d = await makeDebate(db, await makeUser(db));
    await act(mod, { action: 'lock', targetType: 'debate', targetId: d });
    const res = await app.inject({ method: 'GET', url: '/v1/admin/actions?limit=1', headers: as(mod) });
    const body = res.json() as { items: { targetId: string; action: string; moderator: { id: string } }[] };
    expect(body.items[0]).toMatchObject({ targetId: d, action: 'lock', moderator: { id: mod } });
  });
});

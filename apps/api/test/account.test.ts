import { randomUUID } from 'node:crypto';
import {
  argumentsTable,
  blocks,
  debates,
  mindChanges,
  notifications,
  reconcileCounters,
  users,
  type Db,
} from '@consensus/db';
import { PURGE_AFTER_MS } from '@consensus/shared';
import { eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildApp, type App } from '../src/app';
import { purgeDeletedUsers } from '../src/jobs/purgeDeletedUsers';
import { setAuthUserDeleter, setImageDeleter } from '../src/services/account';
import { STUB_USER_HEADER } from '../src/services/currentUser';
import { changeMind } from '../src/services/mindChange';
import { setHelpful } from '../src/services/reactions';
import { env } from '../src/env';
import {
  CONTAINER_START_TIMEOUT_MS,
  makeArgument,
  makeBlock,
  makeDebate,
  makeUser,
  makeVoter,
  startTestDb,
  type TestDb,
} from './testDb';

let t: TestDb;
let db: Db;
let app: App;
const clerkDelete = vi.fn(async (_authId: string) => {});

beforeAll(async () => {
  process.env.AUTH_STUB = '1';
  t = await startTestDb();
  db = t.db;
  app = await buildApp({ ...env, NODE_ENV: 'test', DATABASE_URL: t.url });
}, CONTAINER_START_TIMEOUT_MS);
afterAll(async () => {
  delete process.env.AUTH_STUB;
  setAuthUserDeleter(null);
  setImageDeleter(null);
  await app?.close();
  await t?.stop();
});
beforeEach(() => {
  clerkDelete.mockClear();
  setAuthUserDeleter(clerkDelete);
  setImageDeleter(null);
});

/** Image deleter that confirms every key except those in `fail`. */
const imageDeleterExcept = (...fail: string[]) =>
  vi.fn(async (keys: string[]) => keys.filter((k) => !fail.includes(k)));

const as = (userId: string) => ({ [STUB_USER_HEADER]: userId });
const del = (userId: string) => app.inject({ method: 'DELETE', url: '/v1/me', headers: as(userId) });
const getUser = async (id: string) => (await db.select().from(users).where(eq(users.id, id)))[0]!;
const getDebate = async (id: string) => (await db.select().from(debates).where(eq(debates.id, id)))[0]!;

/** A user with profile PII, a debate, an argument with an image, a vote, a mind change and a reaction. */
async function richUser() {
  const other = await makeUser(db);
  const d = await makeDebate(db, other);
  const otherArgB = await makeArgument(db, { debateId: d, authorId: await makeVoter(db, d, 'B'), side: 'B' });
  const me = await makeVoter(db, d, 'A');
  await db
    .update(users)
    .set({ displayName: 'Real Name', email: `${randomUUID()}@x.io`, bio: 'bio', avatarKey: 'av/1', showVotes: true })
    .where(eq(users.id, me));
  const myArg = await makeArgument(db, { debateId: d, authorId: me, side: 'A' });
  await db.update(argumentsTable).set({ imageKey: `img/${myArg}`, imageStatus: 'ok' }).where(eq(argumentsTable.id, myArg));
  const myDebate = await makeDebate(db, me);
  await setHelpful(db, { userId: me, argumentId: otherArgB, on: true });
  await changeMind(db, { userId: me, debateId: d, creditedArgumentId: otherArgB, note: 'You got me' });
  await makeBlock(db, me, other);
  await makeBlock(db, other, me);
  await db.insert(notifications).values({ userId: me, type: 'reply', payload: {} });
  return { me, other, d, myArg, myDebate, otherArgB };
}

describe('DELETE /v1/me', () => {
  it('erases profile PII, keeps posts and counts, calls Clerk once, is idempotent', async () => {
    const { me, d, myArg } = await richUser();
    const authId = (await getUser(me)).authId;
    const before = await getDebate(d);

    const res = await del(me);
    expect(res.statusCode).toBe(204);

    const u = await getUser(me);
    expect(u).toMatchObject({
      status: 'deleted',
      displayName: null,
      email: null,
      bio: null,
      avatarKey: 'av/1', // kept until the object is confirmed deleted (no image deleter wired)
      showVotes: false,
      authId, // kept until purge so auth can refuse the session
    });
    expect(u.deletedAt).toBeInstanceOf(Date);
    expect(u.username).toMatch(/^deleted_[a-f0-9]{20}$/);

    const [arg] = await db.select().from(argumentsTable).where(eq(argumentsTable.id, myArg));
    expect(arg).toMatchObject({ body: 'A point', status: 'visible', imageKey: `img/${myArg}`, imageStatus: 'hidden' });

    const after = await getDebate(d);
    expect([after.votesA, after.votesB, after.changesToB]).toEqual([before.votesA, before.votesB, before.changesToB]);
    expect(await db.select().from(blocks).where(sql`${blocks.blockerId} = ${me} or ${blocks.blockedId} = ${me}`)).toEqual([]);
    expect(await db.select().from(notifications).where(eq(notifications.userId, me))).toEqual([]);

    expect(clerkDelete).toHaveBeenCalledTimes(1);
    expect(clerkDelete).toHaveBeenCalledWith(authId);

    // The auth plugin now refuses deleted accounts, so a repeat call is 401 and changes nothing.
    const again = await del(me);
    expect(again.statusCode).toBe(401);
    expect(again.json()).toMatchObject({ code: 'UNAUTHENTICATED' });
    expect(clerkDelete).toHaveBeenCalledTimes(1);
    expect((await getUser(me)).username).toBe(u.username);
  });

  it('clears only the image keys the deleter confirmed', async () => {
    const { me, myArg } = await richUser();
    const deleter = imageDeleterExcept(`img/${myArg}`);
    setImageDeleter(deleter);
    expect((await del(me)).statusCode).toBe(204);
    expect(deleter).toHaveBeenCalledWith(expect.arrayContaining(['av/1', `img/${myArg}`]));
    expect((await getUser(me)).avatarKey).toBeNull();
    const [arg] = await db.select().from(argumentsTable).where(eq(argumentsTable.id, myArg));
    expect(arg).toMatchObject({ imageKey: `img/${myArg}`, imageStatus: 'hidden' });
  });

  it('keeps image keys when the image deleter throws', async () => {
    const { me } = await richUser();
    setImageDeleter(async () => {
      throw new Error('r2 down');
    });
    expect((await del(me)).statusCode).toBe(204);
    expect((await getUser(me)).avatarKey).toBe('av/1');
  });

  it('still returns 204 when the Clerk delete fails', async () => {
    const me = await makeUser(db);
    setAuthUserDeleter(async () => {
      throw new Error('clerk down');
    });
    expect((await del(me)).statusCode).toBe(204);
    expect((await getUser(me)).status).toBe('deleted');
  });

  it('401 when unauthenticated or the user row does not exist', async () => {
    const res = await app.inject({ method: 'DELETE', url: '/v1/me' });
    expect(res.statusCode).toBe(401);
    expect(res.json()).toMatchObject({ code: 'UNAUTHENTICATED' });
    expect((await del(randomUUID())).statusCode).toBe(401);
  });
});

describe('GET /v1/me/export', () => {
  it('returns own data as a JSON download, without other usersג€™ PII', async () => {
    const { me, other, d, myArg, myDebate, otherArgB } = await richUser();
    await db.update(users).set({ email: 'other-secret@x.io', displayName: 'Other Secret' }).where(eq(users.id, other));

    const res = await app.inject({ method: 'GET', url: '/v1/me/export', headers: as(me) });
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toContain('application/json');
    expect(res.headers['content-disposition']).toMatch(
      /^attachment; filename="consensus-export-\d{4}-\d{2}-\d{2}\.json"$/,
    );

    const body = res.json();
    expect(body.profile).toMatchObject({ id: me, displayName: 'Real Name', bio: 'bio' });
    expect(body.settings).toEqual({ showVotes: true });
    expect(body.debates.map((x: { id: string }) => x.id)).toEqual([myDebate]);
    expect(body.posts.map((x: { id: string }) => x.id)).toEqual([myArg]);
    expect(body.stances).toEqual([expect.objectContaining({ debateId: d, side: 'B', sideLabel: 'No' })]);
    expect(body.mindChanges).toEqual([
      expect.objectContaining({ debateId: d, fromSide: 'A', toSide: 'B', creditedArgumentId: otherArgB, note: 'You got me' }),
    ]);
    expect(body.helpfulReactions).toEqual([expect.objectContaining({ argumentId: otherArgB, kind: 'helpful' })]);
    expect(body.blocks).toEqual([expect.objectContaining({ userId: other })]);
    expect(res.body).not.toContain('other-secret@x.io');
    expect(res.body).not.toContain('Other Secret');
  });

  it('401 when unauthenticated or deleted', async () => {
    expect((await app.inject({ method: 'GET', url: '/v1/me/export' })).statusCode).toBe(401);
    const me = await makeUser(db);
    await del(me);
    expect((await app.inject({ method: 'GET', url: '/v1/me/export', headers: as(me) })).statusCode).toBe(401);
  });
});

describe('purgeDeletedUsers', () => {
  const backdate = (id: string, ms: number) =>
    db.execute(sql`update users set deleted_at = now() - make_interval(secs => ${ms / 1000}) where id = ${id}`);

  it('erases remaining PII only for users deleted > 30 days ago; counts survive reconcile', async () => {
    const oldUser = await richUser();
    const old = { ...oldUser, authId: (await getUser(oldUser.me)).authId };
    const recent = await richUser();
    const active = await richUser();
    await del(old.me);
    await del(recent.me);
    const DAY = 24 * 60 * 60 * 1000;
    await backdate(old.me, PURGE_AFTER_MS + DAY);
    await backdate(recent.me, DAY);
    const recentBefore = await getUser(recent.me);
    const activeBefore = await getUser(active.me);
    const debateBefore = await getDebate(old.d);

    setImageDeleter(imageDeleterExcept());
    clerkDelete.mockClear();
    const res = await purgeDeletedUsers(db);
    expect(res.userIds).toContain(old.me);
    expect(res.purgedIds).toContain(old.me);
    expect(res.userIds).not.toContain(recent.me);
    expect(res.userIds).not.toContain(active.me);
    expect(res.imageKeys).toEqual(expect.arrayContaining([`img/${old.myArg}`, 'av/1']));
    expect(clerkDelete).toHaveBeenCalledWith(old.authId);

    const purged = await getUser(old.me);
    expect(purged.authId).toBe(`purged:${old.me}`);
    expect(purged).toMatchObject({ displayName: null, email: null, bio: null, avatarKey: null });
    const [arg] = await db.select().from(argumentsTable).where(eq(argumentsTable.id, old.myArg));
    expect(arg).toMatchObject({ body: 'A point', imageKey: null, imageStatus: null });
    const [mc] = await db.select().from(mindChanges).where(eq(mindChanges.userId, old.me));
    expect(mc).toMatchObject({ note: null });

    expect(await getUser(recent.me)).toEqual(recentBefore);
    expect(await getUser(active.me)).toEqual(activeBefore);

    await reconcileCounters(db);
    const debateAfter = await getDebate(old.d);
    expect([debateAfter.votesA, debateAfter.votesB, debateAfter.changesToA, debateAfter.changesToB]).toEqual([
      debateBefore.votesA,
      debateBefore.votesB,
      debateBefore.changesToA,
      debateBefore.changesToB,
    ]);

    expect((await purgeDeletedUsers(db)).userIds).not.toContain(old.me);
  });

  const DAY = 24 * 60 * 60 * 1000;
  const deletedLongAgo = async () => {
    const u = await richUser();
    await del(u.me);
    await backdate(u.me, PURGE_AFTER_MS + DAY);
    return { ...u, authId: (await getUser(u.me)).authId };
  };

  it('keeps auth_id when the Clerk delete fails, erases the rest, retries next run', async () => {
    const u = await deletedLongAgo();
    setAuthUserDeleter(async (authId) => {
      if (authId === u.authId) throw new Error('clerk down');
    });
    const first = await purgeDeletedUsers(db);
    expect(first.userIds).toContain(u.me);
    expect(first.purgedIds).not.toContain(u.me);
    expect((await getUser(u.me)).authId).toBe(u.authId);
    const [mc] = await db.select().from(mindChanges).where(eq(mindChanges.userId, u.me));
    expect(mc).toMatchObject({ note: null });

    setAuthUserDeleter(clerkDelete);
    const second = await purgeDeletedUsers(db);
    expect(second.purgedIds).toContain(u.me);
    expect((await getUser(u.me)).authId).toBe(`purged:${u.me}`);
  });

  it('keeps auth_id and image keys when Clerk and R2 are not configured', async () => {
    const u = await deletedLongAgo();
    setAuthUserDeleter(null);
    const res = await purgeDeletedUsers(db);
    expect(res.purgedIds).not.toContain(u.me);
    expect(await getUser(u.me)).toMatchObject({ authId: u.authId, avatarKey: 'av/1' });
    const [arg] = await db.select().from(argumentsTable).where(eq(argumentsTable.id, u.myArg));
    expect(arg?.imageKey).toBe(`img/${u.myArg}`);
  });

  it('processes every due user across batches', async () => {
    const a = await deletedLongAgo();
    const b = await deletedLongAgo();
    const res = await purgeDeletedUsers(db, { batchSize: 1 });
    expect(res.purgedIds).toEqual(expect.arrayContaining([a.me, b.me]));
  });
});

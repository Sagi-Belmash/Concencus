import { debates, type Db, users } from '@consensus/db';
import { DELETED_USER_LABEL, type ArgumentsPage, type FeedPage, type Me, type PublicProfile } from '@consensus/shared';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp, type App } from '../src/app';
import { env } from '../src/env';
import { STUB_USER_HEADER } from '../src/services/currentUser';
import { changeMind } from '../src/services/mindChange';
import { createArgument } from '../src/services/posting';
import { castStance } from '../src/services/vote';
import {
  CONTAINER_START_TIMEOUT_MS,
  makeBlock,
  makeCategory,
  makeDebate,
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

const as = (userId: string | null) => (userId ? { [STUB_USER_HEADER]: userId } : {});
const usernameOf = async (id: string) =>
  (await db.select({ u: users.username }).from(users).where(eq(users.id, id)))[0]!.u;
const softDelete = (id: string) =>
  db
    .update(users)
    .set({ status: 'deleted', deletedAt: new Date(), username: `deleted_${id.slice(-8)}`, displayName: null })
    .where(eq(users.id, id));

async function get<T>(url: string, userId: string | null = null): Promise<{ status: number; body: T }> {
  const res = await app.inject({ method: 'GET', url, headers: as(userId) });
  return { status: res.statusCode, body: res.json() as T };
}

describe('GET /me', () => {
  it('stats, badges, own votes (always), blocked users, debates today', async () => {
    const me = await makeUser(db);
    const d = await makeDebate(db, me);
    await db.update(debates).set({ votesA: 50 }).where(eq(debates.id, d)); // Debate Starter
    const other = await makeDebate(db, await makeUser(db));
    const author = await makeVoter(db, other, 'B');
    const arg = await createArgument(db, { userId: author, debateId: other, body: 'b' });
    const res = await app.inject({ method: 'POST', url: `/v1/debates/${other}/stance`, headers: { ...as(me), 'idempotency-key': 'k1' }, payload: { side: 'A' } });
    expect(res.statusCode).toBe(201);
    await createArgument(db, { userId: me, debateId: other, body: 'mine' });
    await changeMind(db, { userId: me, debateId: other, creditedArgumentId: arg.id });
    const blocked = await makeUser(db);
    await makeBlock(db, me, blocked);

    const { status, body } = await get<Me>('/v1/me', me);
    expect(status).toBe(200);
    expect(body).toMatchObject({
      id: me,
      showVotes: false,
      stats: { debatesStarted: 1, argumentsPosted: 1, mindsChanged: 1, persuadedCount: 0 },
      debatesCreatedToday: 1,
      votes: [{ debateId: other, side: 'B', sideLabel: 'No' }],
      blockedUsers: [{ id: blocked }],
    });
    expect(body.badges.sort()).toEqual(['debate_starter', 'open_mind']);
  });

  it('401 when signed out', async () => {
    expect((await get('/v1/me')).status).toBe(401);
  });
});

describe('PATCH /me', () => {
  it('updates fields; blank bio → null; taken username → VALIDATION', async () => {
    const me = await makeUser(db);
    const taken = await usernameOf(await makeUser(db));
    const ok = await app.inject({
      method: 'PATCH',
      url: '/v1/me',
      headers: as(me),
      payload: { displayName: 'Nik', bio: '', showVotes: true, username: `n_${me.slice(0, 8)}` },
    });
    expect(ok.statusCode, ok.body).toBe(200);
    expect(ok.json()).toMatchObject({ displayName: 'Nik', bio: null, showVotes: true });

    const dup = await app.inject({ method: 'PATCH', url: '/v1/me', headers: as(me), payload: { username: taken } });
    expect(dup.statusCode).toBe(400);
    expect(dup.json()).toMatchObject({ code: 'VALIDATION' });
    const bad = await app.inject({ method: 'PATCH', url: '/v1/me', headers: as(me), payload: { role: 'admin' } });
    expect(bad.statusCode).toBe(400);
  });
});

describe('GET /users/:username', () => {
  it('votes only when showVotes is on; blockedByMe; case-insensitive', async () => {
    const u = await makeUser(db);
    const d = await makeDebate(db, await makeUser(db));
    const viewer = await makeUser(db);
    await makeBlock(db, viewer, u);
    await castStance(db, { userId: u, debateId: d, side: 'A' });
    const name = await usernameOf(u);

    const hidden = await get<PublicProfile>(`/v1/users/${name.toUpperCase()}`, viewer);
    expect(hidden.status).toBe(200);
    expect(hidden.body).toMatchObject({ id: u, votes: null, blockedByMe: true });
    expect(hidden.body).not.toHaveProperty('email');

    await db.update(users).set({ showVotes: true }).where(eq(users.id, u));
    const shown = await get<PublicProfile>(`/v1/users/${name}`);
    expect(shown.body).toMatchObject({ votes: [{ debateId: d, side: 'A', sideLabel: 'Yes' }], blockedByMe: false });
  });

  it('404 for unknown and deleted users', async () => {
    const u = await makeUser(db);
    const name = await usernameOf(u);
    await softDelete(u);
    expect((await get(`/v1/users/${name}`)).status).toBe(404);
    expect((await get(`/v1/users/deleted_${u.slice(-8)}`)).status).toBe(404);
    expect((await get('/v1/users/nobody_here')).status).toBe(404);
  });
});

describe('deleted authors (§2.18, C2 soft delete)', () => {
  it('show as "Deleted user" on feed cards and arguments', async () => {
    const c = await makeCategory(db);
    const author = await makeUser(db);
    const d = await makeDebate(db, author, { categoryId: c.id });
    await castAndPost(author, d);
    await softDelete(author);
    const deleted = { id: null, username: null, displayName: DELETED_USER_LABEL, avatarUrl: null };

    const feed = await get<FeedPage>(`/v1/debates?category=${c.slug}`);
    expect(feed.body.items[0]?.author).toEqual(deleted);
    const args = await get<ArgumentsPage>(`/v1/debates/${d}/arguments?side=A`);
    expect(args.body.items[0]).toMatchObject({ author: deleted, body: 'kept text' });
  });
});

async function castAndPost(userId: string, debateId: string) {
  await castStance(db, { userId, debateId, side: 'A' });
  await createArgument(db, { userId, debateId, body: 'kept text' });
}

describe('PATCH /me avatarKey', () => {
  it('only your own upload; null removes the avatar', async () => {
    const me = await makeUser(db);
    const other = await makeUser(db);
    const patchAvatar = (avatarKey: string | null) =>
      app.inject({ method: 'PATCH', url: '/v1/me', headers: as(me), payload: { avatarKey } });

    const stolen = await patchAvatar(`u/${other}/0b6f1c1e-1b2c-4c1a-9a55-3f4e5d6c7b8a.png`);
    expect(stolen.statusCode).toBe(400);
    expect(stolen.json()).toMatchObject({ code: 'VALIDATION', message: 'Invalid image' });

    expect((await patchAvatar(`u/${me}/0b6f1c1e-1b2c-4c1a-9a55-3f4e5d6c7b8a.png`)).statusCode).toBe(200);
    expect((await patchAvatar(null)).statusCode).toBe(200);
    const [row] = await db.select({ k: users.avatarKey }).from(users).where(eq(users.id, me));
    expect(row?.k).toBeNull();
  });
});

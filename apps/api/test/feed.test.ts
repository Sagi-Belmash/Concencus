import { randomUUID } from 'node:crypto';
import { debates, type Db, users } from '@consensus/db';
import { DELETED_USER_LABEL, type DebateDetail, type FeedPage } from '@consensus/shared';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp, type App } from '../src/app';
import { env } from '../src/env';
import { STUB_USER_HEADER } from '../src/services/currentUser';
import { changeMind } from '../src/services/mindChange';
import {
  CONTAINER_START_TIMEOUT_MS,
  makeArgument,
  makeReply,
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

async function get<T>(url: string, userId: string | null = null): Promise<T> {
  const res = await app.inject({ method: 'GET', url, headers: as(userId) });
  expect(res.statusCode, res.body).toBe(200);
  return res.json() as T;
}

const feed = (q: string, viewer: string | null = null) => get<FeedPage>(`/v1/debates?${q}`, viewer);
const ids = (p: FeedPage) => p.items.map((d) => d.id);

describe('GET /categories', () => {
  it('lists categories', async () => {
    const c = await makeCategory(db);
    const res = await get<{ items: { slug: string }[] }>('/v1/categories');
    expect(res.items.map((x) => x.slug)).toContain(c.slug);
  });
});

describe('GET /debates (feed)', () => {
  it('filters by category, hides removed debates, sorts new/top/trending', async () => {
    const c = await makeCategory(db);
    const author = await makeUser(db);
    const first = await makeDebate(db, author, { categoryId: c.id });
    const second = await makeDebate(db, author, { categoryId: c.id });
    await makeDebate(db, author, { categoryId: c.id, status: 'removed' });
    await makeDebate(db, author); // other category

    await db.update(debates).set({ createdAt: new Date(Date.now() - 60_000) }).where(eq(debates.id, first));
    await makeVoter(db, first, 'A');
    await makeVoter(db, first, 'B');
    await db.update(debates).set({ hotScore: 5 }).where(eq(debates.id, second));

    expect(ids(await feed(`sort=new&category=${c.slug}`))).toEqual([second, first]);
    expect(ids(await feed(`sort=top&category=${c.slug}`))).toEqual([first, second]);
    expect(ids(await feed(`category=${c.slug}`))).toEqual([second, first]); // trending default

    const page = await feed(`sort=top&category=${c.slug}`);
    expect(page.items[0]).toMatchObject({
      counts: { votesA: 1, votesB: 1 },
      mindsChanged: 0,
      category: { id: c.id, slug: c.slug },
      status: 'open',
    });
  });

  it('pages with a cursor: every debate exactly once, ties included', async () => {
    const c = await makeCategory(db);
    const author = await makeUser(db);
    const made = new Set<string>();
    for (let i = 0; i < 5; i++) made.add(await makeDebate(db, author, { categoryId: c.id }));

    for (const sort of ['new', 'top', 'trending']) {
      const seen: string[] = [];
      let cursor: string | null = null;
      do {
        const q: string = `sort=${sort}&limit=2&category=${c.slug}${cursor ? `&cursor=${cursor}` : ''}`;
        const page = await feed(q);
        seen.push(...ids(page));
        cursor = page.nextCursor;
      } while (cursor);
      expect(seen.sort()).toEqual([...made].sort());
    }
  });

  it('rejects a bad cursor', async () => {
    const res = await app.inject({ method: 'GET', url: '/v1/debates?cursor=nope' });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toMatchObject({ code: 'VALIDATION' });
  });

  it('hides debates by users blocked either way', async () => {
    const c = await makeCategory(db);
    const [viewer, blockedByMe, blocksMe, other] = [
      await makeUser(db),
      await makeUser(db),
      await makeUser(db),
      await makeUser(db),
    ];
    await makeDebate(db, blockedByMe, { categoryId: c.id });
    await makeDebate(db, blocksMe, { categoryId: c.id });
    const visible = await makeDebate(db, other, { categoryId: c.id });
    await makeBlock(db, viewer, blockedByMe);
    await makeBlock(db, blocksMe, viewer);

    expect(ids(await feed(`category=${c.slug}`, viewer))).toEqual([visible]);
    expect(await feed(`category=${c.slug}`)).toMatchObject({ items: { length: 3 } });
  });
});

describe('GET /debates/:id', () => {
  it('per-side argument counts: top level, visible, blocks hidden for the viewer', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const a1 = await makeVoter(db, d, 'A');
    const a2 = await makeVoter(db, d, 'A');
    const b = await makeVoter(db, d, 'B');
    const argA = await makeArgument(db, { debateId: d, authorId: a1, side: 'A' });
    await makeArgument(db, { debateId: d, authorId: a2, side: 'A' });
    await makeArgument(db, { debateId: d, authorId: a1, side: 'A', status: 'hidden' });
    await makeArgument(db, { debateId: d, authorId: b, side: 'B' });
    await makeReply(db, { debateId: d, parentId: argA, authorId: b, side: 'B' });

    expect(await get<DebateDetail>(`/v1/debates/${d}`)).toMatchObject({ argumentCountA: 2, argumentCountB: 1 });
    const viewer = await makeUser(db);
    await makeBlock(db, viewer, a2);
    expect(await get<DebateDetail>(`/v1/debates/${d}`, viewer)).toMatchObject({ argumentCountA: 1, argumentCountB: 1 });
  });

  it('returns counts and only the viewer’s own stance', async () => {
    const author = await makeUser(db);
    const d = await makeDebate(db, author);
    const voter = await makeVoter(db, d, 'B');

    const mine = await get<DebateDetail>(`/v1/debates/${d}`, voter);
    expect(mine).toMatchObject({ myStance: 'B', counts: { votesB: 1 }, isMine: false, labelsLocked: true });
    expect(mine.result).toBeNull();

    expect(await get<DebateDetail>(`/v1/debates/${d}`)).toMatchObject({ myStance: null, isMine: false });
    expect(await get<DebateDetail>(`/v1/debates/${d}`, author)).toMatchObject({ myStance: null, isMine: true });
  });

  it('labels are unlocked while there are no votes and the edit window is open', async () => {
    const d = await makeDebate(db, await makeUser(db));
    expect(await get<DebateDetail>(`/v1/debates/${d}`)).toMatchObject({ labelsLocked: false });
  });

  it('shows nextMindChangeAt after a mind change', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const authorB = await makeVoter(db, d, 'B');
    const arg = await makeArgument(db, { debateId: d, authorId: authorB, side: 'B' });
    const me = await makeVoter(db, d, 'A');
    const res = await changeMind(db, { userId: me, debateId: d, creditedArgumentId: arg });
    const detail = await get<DebateDetail>(`/v1/debates/${d}`, me);
    expect(detail).toMatchObject({ myStance: 'B', nextMindChangeAt: res.nextMindChangeAt, mindsChanged: 1 });
  });

  it('404 for removed or unknown debates', async () => {
    const d = await makeDebate(db, await makeUser(db), { status: 'removed' });
    for (const id of [d, randomUUID()]) {
      const res = await app.inject({ method: 'GET', url: `/v1/debates/${id}` });
      expect(res.statusCode).toBe(404);
      expect(res.json()).toMatchObject({ code: 'NOT_FOUND' });
    }
  });

  it('past ends_at reads as closed with a result card, even before the close job', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const authorB = await makeVoter(db, d, 'B');
    const arg = await makeArgument(db, { debateId: d, authorId: authorB, side: 'B' });
    const me = await makeVoter(db, d, 'A');
    await makeVoter(db, d, 'B');
    await changeMind(db, { userId: me, debateId: d, creditedArgumentId: arg });
    const endsAt = new Date(Date.now() - 1000);
    await db.update(debates).set({ endsAt }).where(eq(debates.id, d));

    const detail = await get<DebateDetail>(`/v1/debates/${d}`);
    expect(detail.status).toBe('closed');
    expect(detail.result).toMatchObject({
      votesA: 0,
      votesB: 3,
      winner: 'B',
      mindsChanged: 1,
      mostPersuasive: { id: arg, persuadedCount: 1, authorSide: 'B' },
      closedAt: endsAt.toISOString(),
    });
  });

  it('a deleted author shows as "Deleted user"', async () => {
    const author = await makeUser(db);
    const d = await makeDebate(db, author);
    await db.update(users).set({ status: 'deleted', deletedAt: new Date() }).where(eq(users.id, author));
    const detail = await get<DebateDetail>(`/v1/debates/${d}`);
    expect(detail.author).toEqual({ id: null, username: null, displayName: DELETED_USER_LABEL, avatarUrl: null });
  });
});

import { randomUUID } from 'node:crypto';
import { debates, reconcileCounters, type Db, type Tx } from '@consensus/db';
import { MAX_TAGS_PER_DEBATE, type DebateDetail, type FeedPage, type TagsResponse } from '@consensus/shared';
import { eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp, type App } from '../src/app';
import { env } from '../src/env';
import { STUB_USER_HEADER } from '../src/services/currentUser';
import { createDebate } from '../src/services/debateWrite';
import { setDebateTags } from '../src/services/tags';
import { raceWith } from './race';
import {
  CONCURRENCY_TEST_TIMEOUT_MS,
  CONTAINER_START_TIMEOUT_MS,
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
let categoryId: number;

beforeAll(async () => {
  process.env.AUTH_STUB = '1';
  t = await startTestDb();
  db = t.db;
  app = await buildApp({ ...env, NODE_ENV: 'test', DATABASE_URL: t.url });
  categoryId = (await makeCategory(db)).id;
}, CONTAINER_START_TIMEOUT_MS);
afterAll(async () => {
  delete process.env.AUTH_STUB;
  await app?.close();
  await t?.stop();
});

/** A tag no other test uses (the DB is shared within the file). */
const fresh = (prefix = 't') => `${prefix}${randomUUID().replace(/-/g, '').slice(0, 10)}`;

const as = (userId: string) => ({ [STUB_USER_HEADER]: userId });
const body = (tags: unknown, over: Record<string, unknown> = {}) => ({
  title: 'Is cereal a soup?',
  sideALabel: 'Soup',
  sideBLabel: 'Not soup',
  categoryId,
  tags,
  ...over,
});
const create = (userId: string, tags: unknown, over: Record<string, unknown> = {}) =>
  app.inject({ method: 'POST', url: '/v1/debates', headers: as(userId), payload: body(tags, over) });
const patch = (userId: string, id: string, payload: Record<string, unknown>) =>
  app.inject({ method: 'PATCH', url: `/v1/debates/${id}`, headers: as(userId), payload });
async function get<T>(url: string): Promise<T> {
  const res = await app.inject({ method: 'GET', url });
  expect(res.statusCode, res.body).toBe(200);
  return res.json() as T;
}
/** A debate with these (normalised) tags, bypassing the API's daily limit. */
async function tagged(tags: string[], opts: { categoryId?: number; status?: string } = {}) {
  const id = await makeDebate(db, await makeUser(db), { categoryId, ...opts });
  await db.transaction((tx) => setDebateTags(tx, id, tags));
  return id;
}
const detail = (id: string) => get<DebateDetail>(`/v1/debates/${id}`);
const feedIds = async (q: string) => (await get<FeedPage>(`/v1/debates?${q}`)).items.map((d) => d.id);

describe('tags on create', () => {
  it('normalises, de-duplicates, sorts; detail and feed show them', async () => {
    const me = await makeUser(db);
    const a = fresh('b');
    const b = fresh('a');
    const res = await create(me, [`#${a.toUpperCase()}`, ` ${a} `, b]);
    expect(res.statusCode, res.body).toBe(201);
    const d = res.json() as DebateDetail;
    expect(d.tags).toEqual([b, a]);
    expect((await detail(d.id)).tags).toEqual([b, a]);
    const page = await get<FeedPage>(`/v1/debates?sort=new&tag=${a}`);
    expect(page.items.map((x) => [x.id, x.tags])).toEqual([[d.id, [b, a]]]);
  });

  it('no tags → []; Hebrew works', async () => {
    const me = await makeUser(db);
    expect(((await create(me, undefined)).json() as DebateDetail).tags).toEqual([]);
    const he = `בישול${randomUUID().slice(0, 4)}`;
    const d = (await create(me, [`#${he}`])).json() as DebateDetail;
    expect(d.tags).toEqual([he.toLowerCase()]);
  });

  it(`more than ${MAX_TAGS_PER_DEBATE} or an invalid tag → 400, nothing created`, async () => {
    const me = await makeUser(db);
    const many = Array.from({ length: MAX_TAGS_PER_DEBATE + 1 }, () => fresh());
    const tooMany = await create(me, many);
    expect(tooMany.statusCode).toBe(400);
    expect(tooMany.json()).toMatchObject({ code: 'VALIDATION' });
    expect((await create(me, ['no way'])).statusCode).toBe(400);
    const [n] = await db.select({ n: sql<number>`count(*)::int` }).from(debates).where(eq(debates.authorId, me));
    expect(n?.n).toBe(0);
    expect((await create(me, many.slice(0, MAX_TAGS_PER_DEBATE))).statusCode).toBe(201);
  });

  it(
    'the same new tag created at the same time: both succeed, one tag row',
    async () => {
      const [u1, u2] = [await makeUser(db), await makeUser(db)];
      const other = await makeDebate(db, u1, { categoryId });
      const tag = fresh();
      // `other` holds the uncommitted new tag row; the create must wait for it, then reuse it.
      const outcome = await raceWith(
        db,
        (tx: Tx) => setDebateTags(tx, other, [tag]),
        () => createDebate(db, u2, { ...body([tag]), endsIn: 'none', tags: [tag] }),
      );
      expect(outcome).toBe('ok');
      const [rows] = await db.execute<{ n: number }>(sql`select count(*)::int as n from tags where name = ${tag}`);
      expect(rows?.n).toBe(1);
      expect((await get<TagsResponse>(`/v1/tags?q=${tag}`)).items).toEqual([{ name: tag, debateCount: 2 }]);
    },
    CONCURRENCY_TEST_TIMEOUT_MS,
  );
});

describe('tags on PATCH', () => {
  it('replaces the whole set, also after the first vote; [] clears', async () => {
    const me = await makeUser(db);
    const [a, b, c] = [fresh('a'), fresh('b'), fresh('c')];
    const d = (await create(me, [a, b])).json() as DebateDetail;
    await makeVoter(db, d.id, 'A');

    const res = await patch(me, d.id, { tags: [c, `#${b}`] });
    expect(res.statusCode, res.body).toBe(200);
    expect((res.json() as DebateDetail).tags).toEqual([b, c]);
    expect(await feedIds(`tag=${a}`)).toEqual([]);

    expect((await patch(me, d.id, { title: 'Only the title?' })).json()).toMatchObject({ tags: [b, c] });
    expect((await patch(me, d.id, { tags: [] })).json()).toMatchObject({ tags: [] });
  });

  it('refused after the window and for others; tags unchanged', async () => {
    const me = await makeUser(db);
    const a = fresh();
    const d = (await create(me, [a])).json() as DebateDetail;
    expect((await patch(await makeUser(db), d.id, { tags: [] })).json()).toMatchObject({ code: 'FORBIDDEN' });
    await db.execute(sql`update debates set created_at = now() - interval '11 minutes' where id = ${d.id}`);
    expect((await patch(me, d.id, { tags: [fresh()] })).json()).toMatchObject({ code: 'EDIT_WINDOW_PASSED' });
    expect((await detail(d.id)).tags).toEqual([a]);
  });
});

describe('feed ?tag=', () => {
  it('filters alone and with category; cursor pages every match once', async () => {
    const other = await makeCategory(db);
    const tag = fresh();
    const ids: string[] = [];
    for (let i = 0; i < 5; i++) ids.push(await tagged([tag, fresh()]));
    const elsewhere = await tagged([tag], { categoryId: other.id });
    await tagged([fresh()]); // without `tag`
    await db.execute(sql`update debates set hot_score = 1 where id = ${ids[0]}`); // ties + one non-tie

    expect(new Set(await feedIds(`tag=%23${tag.toUpperCase()}`))).toEqual(new Set([...ids, elsewhere]));
    expect(await feedIds(`tag=${tag}&category=${other.slug}`)).toEqual([elsewhere]);

    for (const sort of ['trending', 'new', 'top']) {
      const seen: string[] = [];
      let cursor: string | null = null;
      do {
        const q: string = `sort=${sort}&limit=2&tag=${tag}${cursor ? `&cursor=${cursor}` : ''}`;
        const page: FeedPage = await get<FeedPage>(`/v1/debates?${q}`);
        seen.push(...page.items.map((x) => x.id));
        cursor = page.nextCursor;
      } while (cursor);
      expect(seen.sort(), sort).toEqual([...ids, elsewhere].sort());
    }
  });

  it('an invalid tag → 400', async () => {
    expect((await app.inject({ method: 'GET', url: '/v1/debates?tag=no%20way' })).statusCode).toBe(400);
  });
});

describe('GET /tags', () => {
  it('prefix mode: starts-with only, wildcards escaped, removed debates not counted', async () => {
    const p = fresh('p');
    const [one, two, under] = [`${p}one`, `${p}two`, `${p}_x`];
    await tagged([one, two]);
    await tagged([two], { status: 'closed' }); // closed still counts
    await tagged([one, under], { status: 'removed' });
    await tagged([`x${p}`]); // contains p, doesn't start with it

    expect((await get<TagsResponse>(`/v1/tags?q=%23${p.toUpperCase()}`)).items).toEqual([
      { name: two, debateCount: 2 },
      { name: one, debateCount: 1 },
    ]);
    // `_` is literal: matches nothing visible (`${p}_x` is only on a removed debate).
    expect((await get<TagsResponse>(`/v1/tags?q=${p}_`)).items).toEqual([]);
    expect((await get<TagsResponse>(`/v1/tags?q=${p}&limit=1`)).items).toHaveLength(1);
  });

  it('popular mode: most used first, then name; limit default 10, max 20', async () => {
    const top = fresh('a');
    for (let i = 0; i < 2; i++) await tagged([top]);
    const items = (await get<TagsResponse>('/v1/tags')).items;
    expect(items.length).toBeLessThanOrEqual(10);
    expect(items[0]?.debateCount).toBeGreaterThanOrEqual(2);
    for (let i = 1; i < items.length; i++) {
      const [x, y] = [items[i - 1]!, items[i]!];
      expect(x.debateCount > y.debateCount || (x.debateCount === y.debateCount && x.name < y.name)).toBe(true);
    }
    expect((await app.inject({ method: 'GET', url: '/v1/tags?limit=21' })).statusCode).toBe(400);
  });

  it('counters stay clean (reconcileCounters finds no drift)', async () => {
    const drift = await reconcileCounters(db);
    expect([...drift.debates, ...drift.arguments, ...drift.users]).toEqual([]);
  });
});

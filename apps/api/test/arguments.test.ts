import { argumentsTable, type Db } from '@consensus/db';
import type { Argument, ArgumentsPage, RepliesPage } from '@consensus/shared';
import { eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp, type App } from '../src/app';
import { env } from '../src/env';
import { STUB_USER_HEADER } from '../src/services/currentUser';
import { changeMind } from '../src/services/mindChange';
import { createArgument, createReply } from '../src/services/posting';
import { setHelpful } from '../src/services/reactions';
import {
  CONTAINER_START_TIMEOUT_MS,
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

const ids = (p: { items: Argument[] }) => p.items.map((a) => a.id);
const post = (userId: string, debateId: string, body = 'point') => createArgument(db, { userId, debateId, body });
const ageHours = (id: string, h: number) =>
  db
    .update(argumentsTable)
    .set({ createdAt: sql`now() - make_interval(hours => ${h})` })
    .where(eq(argumentsTable.id, id));

describe('POST /debates/:id/arguments', () => {
  it('201 with the post; signed out → 401; body is strict', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const me = await makeVoter(db, d, 'A');
    const url = `/v1/debates/${d}/arguments`;
    const ok = await app.inject({ method: 'POST', url, headers: as(me), payload: { body: '  Trimmed  ' } });
    expect(ok.statusCode).toBe(201);
    expect(ok.json()).toMatchObject({ body: 'Trimmed', authorSide: 'A' });

    const anon = await app.inject({ method: 'POST', url, payload: { body: 'x' } });
    expect(anon.json()).toMatchObject({ code: 'UNAUTHENTICATED' });
    const extra = await app.inject({ method: 'POST', url, headers: as(me), payload: { body: 'x', authorSide: 'B' } });
    expect(extra.statusCode).toBe(400);
  });

  it('POST /arguments/:id/replies → 201', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const me = await makeVoter(db, d, 'A');
    const root = await post(me, d);
    const res = await app.inject({
      method: 'POST',
      url: `/v1/arguments/${root.id}/replies`,
      headers: as(me),
      payload: { body: 'reply' },
    });
    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({ parentId: root.id, depth: 1 });
  });
});

describe('GET /debates/:id/arguments', () => {
  it('one side, top level only, visible only; sorts new / persuasive / top', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const a1 = await makeVoter(db, d, 'A');
    const a2 = await makeVoter(db, d, 'A');
    const b = await makeVoter(db, d, 'B');
    const old = await post(a1, d, 'old');
    const fresh = await post(a2, d, 'fresh');
    const hidden = await post(a1, d, 'hidden');
    await post(b, d, 'other side');
    await createReply(db, { userId: a1, parentId: old.id, body: 'reply' });
    await db.update(argumentsTable).set({ status: 'hidden' }).where(eq(argumentsTable.id, hidden.id));
    await ageHours(old.id, 10);
    // `old` persuaded someone; `fresh` has one strong-point mark.
    const switcher = await makeVoter(db, d, 'B');
    await changeMind(db, { userId: switcher, debateId: d, creditedArgumentId: old.id });
    await setHelpful(db, { userId: b, argumentId: fresh.id, on: true });

    const base = `/v1/debates/${d}/arguments?side=A`;
    expect(ids(await get<ArgumentsPage>(`${base}&sort=new`))).toEqual([fresh.id, old.id]);
    expect(ids(await get<ArgumentsPage>(`${base}&sort=persuasive`))).toEqual([old.id, fresh.id]);
    // top: (1 + 0) / 2^1.5 ≈ 0.35 for fresh vs (0 + 5) / 12^1.5 ≈ 0.12 for old
    expect(ids(await get<ArgumentsPage>(base))).toEqual([fresh.id, old.id]);
  });

  it('viewer flags; all false when signed out', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const author = await makeVoter(db, d, 'B');
    const arg = await post(author, d);
    const me = await makeVoter(db, d, 'A');
    await setHelpful(db, { userId: me, argumentId: arg.id, on: true });
    await changeMind(db, { userId: me, debateId: d, creditedArgumentId: arg.id });

    const url = `/v1/debates/${d}/arguments?side=B`;
    const [mine] = (await get<ArgumentsPage>(url, me)).items;
    expect(mine?.viewer).toEqual({ markedHelpful: true, credited: true, isMine: false });
    const [anon] = (await get<ArgumentsPage>(url)).items;
    expect(anon?.viewer).toEqual({ markedHelpful: false, credited: false, isMine: false });
    const [own] = (await get<ArgumentsPage>(url, author)).items;
    expect(own?.viewer.isMine).toBe(true);
  });

  it('"author later changed their mind" on old posts', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const me = await makeVoter(db, d, 'A');
    const mine = await post(me, d);
    const bAuthor = await makeVoter(db, d, 'B');
    const bArg = await post(bAuthor, d);
    await changeMind(db, { userId: me, debateId: d, creditedArgumentId: bArg.id });
    const [item] = (await get<ArgumentsPage>(`/v1/debates/${d}/arguments?side=A`)).items;
    expect(item).toMatchObject({ id: mine.id, authorSide: 'A', authorChangedSide: true });
  });

  it('hides authors blocked either way', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const [me, x, y, z] = [
      await makeVoter(db, d, 'A'),
      await makeVoter(db, d, 'A'),
      await makeVoter(db, d, 'A'),
      await makeVoter(db, d, 'A'),
    ];
    await post(x, d);
    await post(y, d);
    const zArg = await post(z, d);
    await makeBlock(db, me, x);
    await makeBlock(db, y, me);
    expect(ids(await get<ArgumentsPage>(`/v1/debates/${d}/arguments?side=A`, me))).toEqual([zArg.id]);
  });

  it('pages through top with a cursor, every post once', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const me = await makeVoter(db, d, 'A');
    const made: string[] = [];
    for (let i = 0; i < 5; i++) made.push((await post(me, d, `p${i}`)).id);
    const seen: string[] = [];
    let cursor: string | null = null;
    do {
      const q: string = cursor ? `&cursor=${cursor}` : '';
      const page: ArgumentsPage = await get<ArgumentsPage>(`/v1/debates/${d}/arguments?side=A&limit=2${q}`);
      seen.push(...ids(page));
      cursor = page.nextCursor;
    } while (cursor);
    expect(seen.sort()).toEqual(made.sort());
  });
});

describe('GET /arguments/:id/replies', () => {
  /** root ← r1 ← r2 ← r3 ← r4 (r3 and r4 both stored at depth 3) */
  async function chain() {
    const d = await makeDebate(db, await makeUser(db));
    const a = await makeVoter(db, d, 'A');
    const b = await makeVoter(db, d, 'B');
    const root = await post(a, d);
    const r1 = await createReply(db, { userId: b, parentId: root.id, body: 'r1' });
    const r2 = await createReply(db, { userId: a, parentId: r1.id, body: 'r2' });
    const r3 = await createReply(db, { userId: b, parentId: r2.id, body: 'r3' });
    const r4 = await createReply(db, { userId: a, parentId: r3.id, body: 'r4' });
    return { d, a, b, root, r1, r2, r3, r4 };
  }

  it('3 levels below the post, oldest first; "continue thread" from a depth-3 post', async () => {
    const { root, r1, r2, r3, r4 } = await chain();
    const page = await get<RepliesPage>(`/v1/arguments/${root.id}/replies`);
    expect(page.parent.id).toBe(root.id);
    expect(ids(page)).toEqual([r1.id, r2.id, r3.id]);

    const more = await get<RepliesPage>(`/v1/arguments/${r3.id}/replies`);
    expect(ids(more)).toEqual([r4.id]);
    expect(more.items[0]).toMatchObject({ depth: 3, parentId: r3.id, rootId: root.id });
  });

  it('leaves out hidden posts and their subtree', async () => {
    const { root, r1, r2 } = await chain();
    await db.update(argumentsTable).set({ status: 'hidden' }).where(eq(argumentsTable.id, r2.id));
    expect(ids(await get<RepliesPage>(`/v1/arguments/${root.id}/replies`))).toEqual([r1.id]);
    const res = await app.inject({ method: 'GET', url: `/v1/arguments/${r2.id}/replies` });
    expect(res.statusCode).toBe(404);
  });

  it('leaves out blocked authors and their subtree', async () => {
    const { b, root } = await chain();
    const viewer = await makeUser(db);
    await makeBlock(db, viewer, b); // b wrote r1 and r3
    expect(ids(await get<RepliesPage>(`/v1/arguments/${root.id}/replies`, viewer))).toEqual([]);
  });

  it('pages oldest first', async () => {
    const { root, r1, r2, r3 } = await chain();
    const first = await get<RepliesPage>(`/v1/arguments/${root.id}/replies?limit=2`);
    expect(ids(first)).toEqual([r1.id, r2.id]);
    const second = await get<RepliesPage>(`/v1/arguments/${root.id}/replies?limit=2&cursor=${first.nextCursor}`);
    expect(ids(second)).toEqual([r3.id]);
    expect(second.nextCursor).toBeNull();
  });
});

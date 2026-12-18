import { debates, type Db, type Tx } from '@consensus/db';
import { createDebateBodySchema, DAILY_DEBATE_LIMIT, type DebateDetail, type SimilarResponse } from '@consensus/shared';
import { eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp, type App } from '../src/app';
import { env } from '../src/env';
import { STUB_USER_HEADER } from '../src/services/currentUser';
import { createDebate, patchDebate } from '../src/services/debateWrite';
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

const as = (userId: string) => ({ [STUB_USER_HEADER]: userId });
const body = (over: Record<string, unknown> = {}) => ({
  title: 'Is cereal a soup?',
  sideALabel: 'Soup',
  sideBLabel: 'Not soup',
  categoryId,
  ...over,
});
const create = (userId: string, over: Record<string, unknown> = {}) =>
  app.inject({ method: 'POST', url: '/v1/debates', headers: as(userId), payload: body(over) });
const patch = (userId: string, id: string, payload: Record<string, unknown>) =>
  app.inject({ method: 'PATCH', url: `/v1/debates/${id}`, headers: as(userId), payload });

describe('POST /debates', () => {
  it('201 with the detail; endsIn → endsAt; blank description → null', async () => {
    const me = await makeUser(db);
    const res = await create(me, { endsIn: '7d', description: '  ' });
    expect(res.statusCode, res.body).toBe(201);
    const d = res.json() as DebateDetail;
    expect(d).toMatchObject({ isMine: true, status: 'open', description: null, labelsLocked: false, myStance: null });
    const days = (new Date(d.endsAt!).getTime() - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(6.99);
    expect(days).toBeLessThan(7.01);
    expect((await create(me)).json()).toMatchObject({ endsAt: null });
  });

  it('refuses an unknown category and equal labels', async () => {
    const me = await makeUser(db);
    expect((await create(me, { categoryId: 32000 })).json()).toMatchObject({ code: 'VALIDATION' });
    expect((await create(me, { sideBLabel: 'SOUP' })).statusCode).toBe(400);
  });

  it(`max ${DAILY_DEBATE_LIMIT} a day, also when sent at the same time`, async () => {
    const me = await makeUser(db);
    const results = await Promise.allSettled(
      Array.from({ length: DAILY_DEBATE_LIMIT + 3 }, (_, i) => createDebate(db, me, createDebateBodySchema.parse(body({ title: `T${i}` })))),
    );
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(DAILY_DEBATE_LIMIT);
    const late = await create(me);
    expect(late.statusCode).toBe(429);
    expect(late.json()).toMatchObject({ code: 'DAILY_LIMIT' });

    // A debate older than 24 h no longer counts.
    await db.execute(sql`update debates set created_at = now() - interval '25 hours'
      where id = (select id from debates where author_id = ${me} order by created_at limit 1)`);
    expect((await create(me)).statusCode).toBe(201);
  }, CONCURRENCY_TEST_TIMEOUT_MS);
});

describe('GET /debates/similar', () => {
  it('finds open look-alikes only', async () => {
    const author = await makeUser(db);
    const open = await makeDebate(db, author, { title: 'Should pineapple go on pizza?' });
    await makeDebate(db, author, { title: 'Should pineapple go on pizza!', status: 'closed' });
    await makeDebate(db, author, { title: 'Should pineapple go on pizza??', endsAt: new Date(Date.now() - 1000) });
    await makeDebate(db, author, { title: 'Should pineapple go on a pizza', status: 'removed' });
    await makeDebate(db, author, { title: 'Are cats better than dogs?' });

    const res = await app.inject({
      method: 'GET',
      url: `/v1/debates/similar?title=${encodeURIComponent('should pineapple go on pizza')}`,
      headers: as(await makeUser(db)),
    });
    const { items } = res.json() as SimilarResponse;
    expect(items.map((i) => i.id)).toEqual([open]);
    expect(items[0]!.similarity).toBeGreaterThan(0.6);
  });

  it('needs sign-in', async () => {
    const res = await app.inject({ method: 'GET', url: '/v1/debates/similar?title=pizza' });
    expect(res.json()).toMatchObject({ code: 'UNAUTHENTICATED' });
  });
});

describe('PATCH /debates/:id', () => {
  it('author edits title, description and labels while there are no votes', async () => {
    const me = await makeUser(db);
    const d = await makeDebate(db, me);
    const res = await patch(me, d, { title: 'New title', description: 'Why', sideALabel: 'Yep' });
    expect(res.statusCode, res.body).toBe(200);
    const detail = res.json() as DebateDetail;
    expect(detail).toMatchObject({ title: 'New title', description: 'Why', sideALabel: 'Yep', sideBLabel: 'No' });
    expect(detail.editedAt).not.toBeNull();
  });

  it('refuses others, an empty body, and a label equal to the other one', async () => {
    const me = await makeUser(db);
    const d = await makeDebate(db, me);
    expect((await patch(await makeUser(db), d, { title: 'x' })).json()).toMatchObject({ code: 'FORBIDDEN' });
    expect((await patch(me, d, {})).statusCode).toBe(400);
    expect((await patch(me, d, { sideALabel: 'no' })).json()).toMatchObject({ code: 'VALIDATION' });
  });

  it('labels lock at the first vote; title still editable', async () => {
    const me = await makeUser(db);
    const d = await makeDebate(db, me);
    await makeVoter(db, d, 'A');
    expect((await patch(me, d, { sideBLabel: 'Nope' })).json()).toMatchObject({ code: 'FORBIDDEN' });
    expect((await patch(me, d, { title: 'Still fine' })).statusCode).toBe(200);
  });

  it('a vote landing mid-edit locks the labels', async () => {
    const me = await makeUser(db);
    const d = await makeDebate(db, me);
    const vote = (tx: Tx) => tx.update(debates).set({ votesA: 1 }).where(eq(debates.id, d));
    const edit = () => patchDebate(db, { userId: me, debateId: d, body: { sideALabel: 'Yep' } });
    expect(await raceWith(db, vote, edit)).toBe('FORBIDDEN');
  });

  it('only for 10 minutes; not when locked or closed', async () => {
    const me = await makeUser(db);
    const old = await makeDebate(db, me);
    await db.execute(sql`update debates set created_at = now() - interval '11 minutes' where id = ${old}`);
    expect((await patch(me, old, { title: 'x' })).json()).toMatchObject({ code: 'EDIT_WINDOW_PASSED' });

    const locked = await makeDebate(db, me, { status: 'locked' });
    expect((await patch(me, locked, { title: 'x' })).json()).toMatchObject({ code: 'DEBATE_LOCKED' });
    const closed = await makeDebate(db, me, { status: 'closed' });
    expect((await patch(me, closed, { title: 'x' })).json()).toMatchObject({ code: 'DEBATE_CLOSED' });
  });
});

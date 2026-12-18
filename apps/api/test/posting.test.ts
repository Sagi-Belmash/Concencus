import { argumentsTable, debates, reconcileCounters, type Db, type Tx } from '@consensus/db';
import { isAppError, type ErrorCode, type ServerEvent } from '@consensus/shared';
import { eq } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { setPublisher } from '../src/services/events';
import { createArgument, createReply } from '../src/services/posting';
import { raceWith } from './race';
import {
  CONCURRENCY_TEST_TIMEOUT_MS,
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
const events: ServerEvent[] = [];

beforeAll(async () => {
  t = await startTestDb();
  db = t.db;
  setPublisher((_id, e) => {
    events.push(e);
  });
}, CONTAINER_START_TIMEOUT_MS);
afterAll(async () => {
  setPublisher(() => {});
  await t?.stop();
});
afterEach(async () => {
  events.length = 0;
  expect(await reconcileCounters(db)).toEqual({ debates: [], arguments: [], users: [] });
});

async function codeOf(p: Promise<unknown>): Promise<ErrorCode | 'ok'> {
  try {
    await p;
    return 'ok';
  } catch (e) {
    if (isAppError(e)) return e.code;
    throw e;
  }
}

const countOf = async (debateId: string) =>
  (await db.select({ n: debates.argumentCount }).from(debates).where(eq(debates.id, debateId)))[0]!.n;

describe('createArgument', () => {
  it('needs a stance, stores the side, bumps argument_count, broadcasts', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const stranger = await makeUser(db);
    expect(await codeOf(createArgument(db, { userId: stranger, debateId: d, body: 'hi' }))).toBe('NO_STANCE');

    const me = await makeVoter(db, d, 'B');
    const post = await createArgument(db, { userId: me, debateId: d, body: 'Because.' });
    expect(post).toMatchObject({
      authorSide: 'B',
      depth: 0,
      parentId: null,
      rootId: post.id,
      authorChangedSide: false,
      viewer: { isMine: true, markedHelpful: false, credited: false },
    });
    expect(await countOf(d)).toBe(1);
    expect(events.map((e) => e.type)).toEqual(['counts.updated', 'argument.created', 'counts.updated']);
    const created = events.find((e) => e.type === 'argument.created');
    expect(created && 'argument' in created && created.argument).not.toHaveProperty('viewer');
  });

  it('an image starts pending (no imageUrl until approved)', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const me = await makeVoter(db, d, 'A');
    const post = await createArgument(db, { userId: me, debateId: d, body: 'pic', imageKey: `u/${me}/a1.jpg` });
    expect(post.imageUrl).toBeNull();
    const [row] = await db.select().from(argumentsTable).where(eq(argumentsTable.id, post.id));
    expect(row).toMatchObject({ imageKey: `u/${me}/a1.jpg`, imageStatus: 'pending' });
  });

  it('refuses closed, ended, locked and removed debates', async () => {
    const author = await makeUser(db);
    const cases: [Parameters<typeof makeDebate>[2], ErrorCode][] = [
      [{ status: 'closed' }, 'DEBATE_CLOSED'],
      [{ endsAt: new Date(Date.now() - 1000) }, 'DEBATE_CLOSED'],
      [{ status: 'locked' }, 'DEBATE_LOCKED'],
      [{ status: 'removed' }, 'NOT_FOUND'],
    ];
    for (const [opts, code] of cases) {
      const d = await makeDebate(db, author);
      const me = await makeVoter(db, d, 'A');
      await db.update(debates).set({ status: opts?.status ?? 'open', endsAt: opts?.endsAt ?? null }).where(eq(debates.id, d));
      expect(await codeOf(createArgument(db, { userId: me, debateId: d, body: 'x' }))).toBe(code);
    }
  });

  it('a debate closed mid-request rejects the post', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const me = await makeVoter(db, d, 'A');
    const close = (tx: Tx) => tx.update(debates).set({ status: 'closed' }).where(eq(debates.id, d));
    expect(await raceWith(db, close, () => createArgument(db, { userId: me, debateId: d, body: 'x' }))).toBe(
      'DEBATE_CLOSED',
    );
  });
});

describe('createReply', () => {
  it('threads depth 1, 2, 3 then caps at 3; root and reply_count kept', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const a = await makeVoter(db, d, 'A');
    const b = await makeVoter(db, d, 'B');
    const root = await createArgument(db, { userId: a, debateId: d, body: 'root' });

    let parent = root.id;
    const depths: number[] = [];
    for (let i = 0; i < 4; i++) {
      const r = await createReply(db, { userId: i % 2 ? a : b, parentId: parent, body: `r${i}` });
      expect(r).toMatchObject({ parentId: parent, rootId: root.id, debateId: d });
      depths.push(r.depth);
      parent = r.id;
    }
    expect(depths).toEqual([1, 2, 3, 3]);
    expect(await countOf(d)).toBe(5);
    const [rootRow] = await db.select().from(argumentsTable).where(eq(argumentsTable.id, root.id));
    expect(rootRow?.replyCount).toBe(1);
  });

  it('stores the replier’s own side and needs a stance', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const a = await makeVoter(db, d, 'A');
    const root = await createArgument(db, { userId: a, debateId: d, body: 'root' });
    expect(await codeOf(createReply(db, { userId: await makeUser(db), parentId: root.id, body: 'x' }))).toBe(
      'NO_STANCE',
    );
    const b = await makeVoter(db, d, 'B');
    expect(await createReply(db, { userId: b, parentId: root.id, body: 'x' })).toMatchObject({ authorSide: 'B' });
  });

  it('refuses hidden or unknown parents', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const a = await makeVoter(db, d, 'A');
    const root = await createArgument(db, { userId: a, debateId: d, body: 'root' });
    await db.update(argumentsTable).set({ status: 'hidden' }).where(eq(argumentsTable.id, root.id));
    await db.update(debates).set({ argumentCount: 0 }).where(eq(debates.id, d)); // as moderation would
    expect(await codeOf(createReply(db, { userId: a, parentId: root.id, body: 'x' }))).toBe('NOT_FOUND');
  });

  it('no replies across a block, either way; own post is fine', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const a = await makeVoter(db, d, 'A');
    const b = await makeVoter(db, d, 'B');
    const c = await makeVoter(db, d, 'B');
    const root = await createArgument(db, { userId: a, debateId: d, body: 'root' });
    await makeBlock(db, a, b);
    await makeBlock(db, c, a);
    expect(await codeOf(createReply(db, { userId: b, parentId: root.id, body: 'x' }))).toBe('BLOCKED');
    expect(await codeOf(createReply(db, { userId: c, parentId: root.id, body: 'x' }))).toBe('BLOCKED');
    expect(await codeOf(createReply(db, { userId: a, parentId: root.id, body: 'x' }))).toBe('ok');
  });

  it('many posts and replies at once keep every counter exact', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const voters = await Promise.all(Array.from({ length: 30 }, (_, i) => makeVoter(db, d, i % 2 ? 'A' : 'B')));
    const root = await createArgument(db, { userId: voters[0]!, debateId: d, body: 'root' });
    const results = await Promise.allSettled(
      voters.flatMap((u) => [
        createReply(db, { userId: u, parentId: root.id, body: 'r' }),
        createArgument(db, { userId: u, debateId: d, body: 'a' }),
      ]),
    );
    expect(results.filter((r) => r.status === 'rejected').map((r) => String(r.reason))).toEqual([]);
    expect(await countOf(d)).toBe(1 + 2 * voters.length);
  }, CONCURRENCY_TEST_TIMEOUT_MS);

  it('a parent hidden mid-request rejects the reply', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const a = await makeVoter(db, d, 'A');
    const root = await createArgument(db, { userId: a, debateId: d, body: 'root' });
    const hide = (tx: Tx) => tx.update(argumentsTable).set({ status: 'hidden' }).where(eq(argumentsTable.id, root.id));
    expect(await raceWith(db, hide, () => createReply(db, { userId: a, parentId: root.id, body: 'x' }))).toBe(
      'NOT_FOUND',
    );
    await db.update(argumentsTable).set({ status: 'visible' }).where(eq(argumentsTable.id, root.id));
  });
});

describe('image keys (C4: keys are u/<userId>/<uuid>.<ext>)', () => {
  it('only your own upload can be attached, to arguments and replies', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const me = await makeVoter(db, d, 'A');
    const other = await makeVoter(db, d, 'B');
    const root = await createArgument(db, { userId: me, debateId: d, body: 'root' });
    const bad = [
      `u/${other}/0b6f1c1e-1b2c-4c1a-9a55-3f4e5d6c7b8a.jpg`, // someone else's
      `u/${me}/../${other}/x.jpg`, // walks out of my folder
      `u/${me}/sub/x.jpg`,
      `${me}/x.jpg`,
      'x.jpg',
    ];
    for (const imageKey of bad) {
      expect(await codeOf(createArgument(db, { userId: me, debateId: d, body: 'x', imageKey }))).toBe('VALIDATION');
      expect(await codeOf(createReply(db, { userId: me, parentId: root.id, body: 'x', imageKey }))).toBe('VALIDATION');
    }
    const ok = `u/${me}/0b6f1c1e-1b2c-4c1a-9a55-3f4e5d6c7b8a.webp`;
    expect(await codeOf(createReply(db, { userId: me, parentId: root.id, body: 'x', imageKey: ok }))).toBe('ok');
  });
});

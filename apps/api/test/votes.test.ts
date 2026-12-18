import { reconcileCounters, debates, stances, users, argumentsTable, mindChanges, type Db } from '@consensus/db';
import {
  isAppError,
  MIND_CHANGE_COOLDOWN_MS,
  timestampSchema,
  type ErrorCode,
  type ServerEvent,
} from '@consensus/shared';
import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { setPublisher } from '../src/services/events';
import { changeMind } from '../src/services/mindChange';
import { setHelpful } from '../src/services/reactions';
import { castStance } from '../src/services/vote';
import {
  CLOCK_TOLERANCE_MS,
  CONTAINER_START_TIMEOUT_MS,
  expireCooldown,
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
let events: ServerEvent[] = [];

beforeAll(async () => {
  t = await startTestDb();
  db = t.db;
}, CONTAINER_START_TIMEOUT_MS);
afterAll(() => t?.stop());
beforeEach(() => {
  events = [];
  setPublisher((_id, e) => void events.push(e));
});

async function expectCode(p: Promise<unknown>, code: ErrorCode) {
  const err = await p.then(
    () => null,
    (e: unknown) => e,
  );
  expect(isAppError(err) ? err.code : err).toBe(code);
}

async function expectNoDrift() {
  expect(await reconcileCounters(db)).toEqual({ debates: [], arguments: [], users: [] });
}

const counts = async (id: string) => (await db.select().from(debates).where(eq(debates.id, id)))[0]!;

describe('stance (§2.1–2.2)', () => {
  it('first vote counts and publishes counts.updated', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const u = await makeUser(db);
    const res = await castStance(db, { userId: u, debateId: d, side: 'A' });
    expect(res).toMatchObject({ debateId: d, myStance: 'A', counts: { votesA: 1, votesB: 0 } });
    expect(events).toEqual([{ type: 'counts.updated', debateId: d, counts: res.counts }]);
    await expectNoDrift();
  });

  it('a second vote (same or other side) is ALREADY_VOTED and changes nothing', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const u = await makeVoter(db, d, 'A');
    await expectCode(castStance(db, { userId: u, debateId: d, side: 'B' }), 'ALREADY_VOTED');
    await expectCode(castStance(db, { userId: u, debateId: d, side: 'A' }), 'ALREADY_VOTED');
    expect(await counts(d)).toMatchObject({ votesA: 1, votesB: 0 });
  });

  it('concurrent double vote: exactly one wins', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const u = await makeUser(db);
    const results = await Promise.allSettled(
      Array.from({ length: 10 }, (_, i) => castStance(db, { userId: u, debateId: d, side: i % 2 ? 'A' : 'B' })),
    );
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const c = await counts(d);
    expect(c.votesA + c.votesB).toBe(1);
  });

  it('unknown or removed debate is NOT_FOUND', async () => {
    const u = await makeUser(db);
    await expectCode(castStance(db, { userId: u, debateId: crypto.randomUUID(), side: 'A' }), 'NOT_FOUND');
    const removed = await makeDebate(db, u, { status: 'removed' });
    await expectCode(castStance(db, { userId: u, debateId: removed, side: 'A' }), 'NOT_FOUND');
  });

  it('locked → DEBATE_LOCKED; closed or past ends_at → DEBATE_CLOSED', async () => {
    const u = await makeUser(db);
    const locked = await makeDebate(db, u, { status: 'locked' });
    const closed = await makeDebate(db, u, { status: 'closed' });
    const ended = await makeDebate(db, u, { endsAt: new Date(Date.now() - 1000) });
    await expectCode(castStance(db, { userId: u, debateId: locked, side: 'A' }), 'DEBATE_LOCKED');
    await expectCode(castStance(db, { userId: u, debateId: closed, side: 'A' }), 'DEBATE_CLOSED');
    await expectCode(castStance(db, { userId: u, debateId: ended, side: 'A' }), 'DEBATE_CLOSED');
  });
});

describe('mind change (§2.3–2.4)', () => {
  async function setup() {
    const d = await makeDebate(db, await makeUser(db));
    const authorB = await makeVoter(db, d, 'B');
    const argB = await makeArgument(db, { debateId: d, authorId: authorB, side: 'B' });
    const me = await makeVoter(db, d, 'A');
    events = []; // only count events from the mind change itself
    return { d, authorB, argB, me };
  }

  it('applies every effect in one go and publishes after commit', async () => {
    const { d, authorB, argB, me } = await setup();
    const res = await changeMind(db, { userId: me, debateId: d, creditedArgumentId: argB, note: 'Good point' });

    expect(res).toMatchObject({
      debateId: d,
      fromSide: 'A',
      myStance: 'B',
      creditedArgumentId: argB,
      creditedPersuadedCount: 1,
      counts: { votesA: 0, votesB: 2, changesToA: 0, changesToB: 1, argumentCount: 1 },
    });
    const next = Date.parse(res.nextMindChangeAt) - Date.now();
    expect(Math.abs(next - MIND_CHANGE_COOLDOWN_MS)).toBeLessThan(CLOCK_TOLERANCE_MS);

    const [st] = await db.select().from(stances).where(and(eq(stances.userId, me), eq(stances.debateId, d)));
    expect(st!.side).toBe('B');
    const [mc] = await db.select().from(mindChanges).where(eq(mindChanges.userId, me));
    expect(mc).toMatchObject({ fromSide: 'A', toSide: 'B', creditedArgumentId: argB, note: 'Good point' });
    const [arg] = await db.select().from(argumentsTable).where(eq(argumentsTable.id, argB));
    expect(arg!.persuadedCount).toBe(1);
    const [author] = await db.select().from(users).where(eq(users.id, authorB));
    expect(author!.persuadedCount).toBe(1);
    const [meRow] = await db.select().from(users).where(eq(users.id, me));
    expect(meRow!.mindsChanged).toBe(1);

    expect(events.map((e) => e.type)).toEqual(['counts.updated', 'mind.changed']);
    expect(events[1]).toMatchObject({ toSide: 'B', creditedArgumentId: argB, creditedPersuadedCount: 1 });
    expect(JSON.stringify(events[1])).not.toContain(me); // votes are private
    await expectNoDrift();
  });

  it('NO_STANCE without a vote', async () => {
    const { d, argB } = await setup();
    const stranger = await makeUser(db);
    await expectCode(changeMind(db, { userId: stranger, debateId: d, creditedArgumentId: argB }), 'NO_STANCE');
  });

  it('NOT_FOUND for hidden posts, posts in another debate, unknown ids', async () => {
    const { d, authorB, me } = await setup();
    const hidden = await makeArgument(db, { debateId: d, authorId: authorB, side: 'B', status: 'hidden' });
    const other = await makeDebate(db, authorB);
    const elsewhere = await makeArgument(db, { debateId: other, authorId: authorB, side: 'B' });
    for (const id of [hidden, elsewhere, crypto.randomUUID()]) {
      await expectCode(changeMind(db, { userId: me, debateId: d, creditedArgumentId: id }), 'NOT_FOUND');
    }
  });

  it('CANNOT_CREDIT_OWN for my own post (even one from my old side)', async () => {
    const { d, argB, me } = await setup();
    await changeMind(db, { userId: me, debateId: d, creditedArgumentId: argB });
    // Now on B; my own A post would be the "right" side but is mine.
    const mine = await makeArgument(db, { debateId: d, authorId: me, side: 'A' });
    await expireCooldown(db, me);
    await expectCode(changeMind(db, { userId: me, debateId: d, creditedArgumentId: mine }), 'CANNOT_CREDIT_OWN');
  });

  it('WRONG_SIDE_CREDIT when the post is from my current side', async () => {
    const { d, me } = await setup();
    const otherA = await makeVoter(db, d, 'A');
    const argA = await makeArgument(db, { debateId: d, authorId: otherA, side: 'A' });
    await expectCode(changeMind(db, { userId: me, debateId: d, creditedArgumentId: argA }), 'WRONG_SIDE_CREDIT');
  });

  it('COOLDOWN_ACTIVE within 24 h, with details.retryAt; allowed after', async () => {
    const { d, argB, me } = await setup();
    await changeMind(db, { userId: me, debateId: d, creditedArgumentId: argB });
    const voterA = await makeVoter(db, d, 'A');
    const argA = await makeArgument(db, { debateId: d, authorId: voterA, side: 'A' });

    const err = await changeMind(db, { userId: me, debateId: d, creditedArgumentId: argA }).catch((e: unknown) => e);
    expect(isAppError(err) && err.code).toBe('COOLDOWN_ACTIVE');
    const retryAt = timestampSchema.parse(isAppError(err) ? err.details?.retryAt : undefined);
    expect(Date.parse(retryAt)).toBeGreaterThan(Date.now() + MIND_CHANGE_COOLDOWN_MS - CLOCK_TOLERANCE_MS);

    await expireCooldown(db, me);
    const back = await changeMind(db, { userId: me, debateId: d, creditedArgumentId: argA });
    expect(back).toMatchObject({ fromSide: 'B', myStance: 'A' });
    await expectNoDrift();
  });

  it('the cooldown is per debate: a change in one debate does not block another', async () => {
    const first = await setup();
    await changeMind(db, { userId: first.me, debateId: first.d, creditedArgumentId: first.argB });
    const d2 = await makeDebate(db, await makeUser(db));
    const author2 = await makeVoter(db, d2, 'B');
    const arg2 = await makeArgument(db, { debateId: d2, authorId: author2, side: 'B' });
    await castStance(db, { userId: first.me, debateId: d2, side: 'A' });
    const res = await changeMind(db, { userId: first.me, debateId: d2, creditedArgumentId: arg2 });
    expect(res.myStance).toBe('B');
    await expectNoDrift();
  });

  it('a reply (depth > 0) from the other side can be credited', async () => {
    const { d, argB, me } = await setup();
    const replier = await makeVoter(db, d, 'B');
    const reply = await makeReply(db, { debateId: d, parentId: argB, authorId: replier, side: 'B' });
    const res = await changeMind(db, { userId: me, debateId: d, creditedArgumentId: reply });
    expect(res).toMatchObject({ myStance: 'B', creditedArgumentId: reply, creditedPersuadedCount: 1 });
    const [parent] = await db.select().from(argumentsTable).where(eq(argumentsTable.id, argB));
    expect(parent!.persuadedCount).toBe(0); // credit goes to the reply, not its parent
    await expectNoDrift();
  });

  it('ALREADY_CREDITED: an argument can be credited once per user, ever', async () => {
    const { d, argB, me } = await setup();
    await changeMind(db, { userId: me, debateId: d, creditedArgumentId: argB });
    const voterA = await makeVoter(db, d, 'A');
    const argA = await makeArgument(db, { debateId: d, authorId: voterA, side: 'A' });
    await expireCooldown(db, me);
    await changeMind(db, { userId: me, debateId: d, creditedArgumentId: argA }); // back to A
    await expireCooldown(db, me);
    await expectCode(changeMind(db, { userId: me, debateId: d, creditedArgumentId: argB }), 'ALREADY_CREDITED');
  });

  it('closed / locked debates reject mind changes', async () => {
    const { d, argB, me } = await setup();
    await db.update(debates).set({ endsAt: new Date(Date.now() - 1000) }).where(eq(debates.id, d));
    await expectCode(changeMind(db, { userId: me, debateId: d, creditedArgumentId: argB }), 'DEBATE_CLOSED');
    await db.update(debates).set({ endsAt: null, status: 'locked' }).where(eq(debates.id, d));
    await expectCode(changeMind(db, { userId: me, debateId: d, creditedArgumentId: argB }), 'DEBATE_LOCKED');
  });

  it('a failed mind change writes nothing and publishes nothing', async () => {
    const { d, me } = await setup();
    const before = await counts(d);
    await expectCode(
      changeMind(db, { userId: me, debateId: d, creditedArgumentId: crypto.randomUUID() }),
      'NOT_FOUND',
    );
    expect(await counts(d)).toEqual(before);
    expect(events).toEqual([]);
  });
});

describe('helpful reactions', () => {
  it('PUT/DELETE are idempotent and keep helpful_count exact', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const author = await makeVoter(db, d, 'A');
    const arg = await makeArgument(db, { debateId: d, authorId: author, side: 'A' });
    const u = await makeUser(db);

    expect(await setHelpful(db, { userId: u, argumentId: arg, on: true })).toEqual({
      argumentId: arg,
      helpfulCount: 1,
      markedHelpful: true,
    });
    expect((await setHelpful(db, { userId: u, argumentId: arg, on: true })).helpfulCount).toBe(1);
    expect((await setHelpful(db, { userId: u, argumentId: arg, on: false })).helpfulCount).toBe(0);
    expect(await setHelpful(db, { userId: u, argumentId: arg, on: false })).toMatchObject({
      helpfulCount: 0,
      markedHelpful: false,
    });
    await expectNoDrift();
  });

  it('hidden post → NOT_FOUND; locked → DEBATE_LOCKED; closed → DEBATE_CLOSED', async () => {
    const author = await makeUser(db);
    const d = await makeDebate(db, author);
    const hidden = await makeArgument(db, { debateId: d, authorId: author, side: 'A', status: 'hidden' });
    await expectCode(setHelpful(db, { userId: author, argumentId: hidden, on: true }), 'NOT_FOUND');
    const arg = await makeArgument(db, { debateId: d, authorId: author, side: 'A' });
    await db.update(debates).set({ status: 'locked' }).where(eq(debates.id, d));
    await expectCode(setHelpful(db, { userId: author, argumentId: arg, on: true }), 'DEBATE_LOCKED');
    await db.update(debates).set({ status: 'closed' }).where(eq(debates.id, d));
    await expectCode(setHelpful(db, { userId: author, argumentId: arg, on: true }), 'DEBATE_CLOSED');
  });
});

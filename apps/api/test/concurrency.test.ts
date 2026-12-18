import { argumentsTable, debates, reconcileCounters, users, type Db, type Tx } from '@consensus/db';
import { isAppError, type ErrorCode } from '@consensus/shared';
import { eq, sql } from 'drizzle-orm';
import { setTimeout as sleep } from 'node:timers/promises';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { changeMind } from '../src/services/mindChange';
import { castStance } from '../src/services/vote';
import {
  CONCURRENCY_TEST_TIMEOUT_MS,
  CONTAINER_START_TIMEOUT_MS,
  makeArgument,
  makeDebate,
  makeUser,
  makeVoter,
  startTestDb,
  type TestDb,
} from './testDb';

/** CLAUDE.md §9 (A2) asks for 100 concurrent mind changes. */
const CONCURRENT_VOTERS = 100;
/** Simultaneous mind changes fired by one user. */
const SAME_USER_ATTEMPTS = 10;
/** X↔Y pairs crediting each other across two debates. */
const CROSS_PAIRS = 40;
/** Max time to wait for the racing write to block on a row lock, and how often to check. */
const LOCK_WAIT_TIMEOUT_MS = 10_000;
const LOCK_POLL_MS = 20;

let t: TestDb;
let db: Db;

beforeAll(async () => {
  t = await startTestDb();
  db = t.db;
}, CONTAINER_START_TIMEOUT_MS);
afterAll(() => t?.stop());

describe('concurrency', () => {
  it(`${CONCURRENT_VOTERS} concurrent mind changes on one debate leave correct counts`, async () => {
    const d = await makeDebate(db, await makeUser(db));
    const authorB = await makeVoter(db, d, 'B');
    const argB = await makeArgument(db, { debateId: d, authorId: authorB, side: 'B' });
    const voters = await Promise.all(Array.from({ length: CONCURRENT_VOTERS }, () => makeVoter(db, d, 'A')));

    const results = await Promise.allSettled(
      voters.map((userId) => changeMind(db, { userId, debateId: d, creditedArgumentId: argB })),
    );
    expect(results.filter((r) => r.status === 'rejected')).toEqual([]);

    const [deb] = await db.select().from(debates).where(eq(debates.id, d));
    expect(deb).toMatchObject({ votesA: 0, votesB: CONCURRENT_VOTERS + 1, changesToA: 0, changesToB: CONCURRENT_VOTERS });
    const [arg] = await db.select().from(argumentsTable).where(eq(argumentsTable.id, argB));
    expect(arg!.persuadedCount).toBe(CONCURRENT_VOTERS);
    const [author] = await db.select().from(users).where(eq(users.id, authorB));
    expect(author!.persuadedCount).toBe(CONCURRENT_VOTERS);

    expect(await reconcileCounters(db)).toEqual({ debates: [], arguments: [], users: [] });
  }, CONCURRENCY_TEST_TIMEOUT_MS);

  it(`one user firing ${SAME_USER_ATTEMPTS} mind changes at once: exactly one wins`, async () => {
    const d = await makeDebate(db, await makeUser(db));
    const args = await Promise.all(
      Array.from({ length: SAME_USER_ATTEMPTS }, async () => {
        const author = await makeVoter(db, d, 'B');
        return makeArgument(db, { debateId: d, authorId: author, side: 'B' });
      }),
    );
    const me = await makeUser(db);
    await castStance(db, { userId: me, debateId: d, side: 'A' });

    const results = await Promise.allSettled(
      args.map((creditedArgumentId) => changeMind(db, { userId: me, debateId: d, creditedArgumentId })),
    );
    const ok = results.filter((r) => r.status === 'fulfilled');
    const codes = results.flatMap((r) => (r.status === 'rejected' && isAppError(r.reason) ? [r.reason.code] : []));
    expect(ok).toHaveLength(1);
    expect(codes).toHaveLength(SAME_USER_ATTEMPTS - 1);
    // After the winner flips me to B, the rest hit the cooldown or the side check; either is a correct refusal.
    expect(codes.every((c) => c === 'COOLDOWN_ACTIVE' || c === 'WRONG_SIDE_CREDIT')).toBe(true);

    expect(await reconcileCounters(db)).toEqual({ debates: [], arguments: [], users: [] });
  }, CONCURRENCY_TEST_TIMEOUT_MS);

  it('cross-debate pairs (X credits Y in D1 while Y credits X in D2) never deadlock', async () => {
    const pairs = await Promise.all(
      Array.from({ length: CROSS_PAIRS }, async () => {
        const [x, y] = [await makeUser(db), await makeUser(db)];
        const [d1, d2] = [await makeDebate(db, x), await makeDebate(db, y)];
        // D1: Y argues for B, X sits on A. D2: X argues for B, Y sits on A.
        await castStance(db, { userId: y, debateId: d1, side: 'B' });
        const yArg = await makeArgument(db, { debateId: d1, authorId: y, side: 'B' });
        await castStance(db, { userId: x, debateId: d1, side: 'A' });
        await castStance(db, { userId: x, debateId: d2, side: 'B' });
        const xArg = await makeArgument(db, { debateId: d2, authorId: x, side: 'B' });
        await castStance(db, { userId: y, debateId: d2, side: 'A' });
        return { x, y, d1, d2, xArg, yArg };
      }),
    );

    const results = await Promise.allSettled(
      pairs.flatMap((p) => [
        changeMind(db, { userId: p.x, debateId: p.d1, creditedArgumentId: p.yArg }),
        changeMind(db, { userId: p.y, debateId: p.d2, creditedArgumentId: p.xArg }),
      ]),
    );
    expect(results.filter((r) => r.status === 'rejected').map((r) => String(r.reason))).toEqual([]);
    expect(await reconcileCounters(db)).toEqual({ debates: [], arguments: [], users: [] });
  }, CONCURRENCY_TEST_TIMEOUT_MS);

  /** Polls Postgres until some backend is blocked on a row lock (no fixed sleeps: no flakes). */
  async function untilAWriteWaitsOnALock() {
    const deadline = Date.now() + LOCK_WAIT_TIMEOUT_MS;
    while (Date.now() < deadline) {
      const [row] = await db.execute<{ n: number }>(
        sql`select count(*)::int as n from pg_stat_activity
            where datname = current_database() and wait_event_type = 'Lock'`,
      );
      if (row && row.n > 0) return;
      await sleep(LOCK_POLL_MS);
    }
    throw new Error('the racing write never blocked on a lock');
  }

  /**
   * Runs `change` in a transaction that stays open (holding its row locks) while `write`
   * starts, then commits it once `write` is blocked. `write` has passed its plain checks
   * by then, and must notice the committed change.
   */
  async function raceWith(change: (tx: Tx) => Promise<unknown>, write: () => Promise<unknown>) {
    let changed!: () => void;
    let release!: () => void;
    const isChanged = new Promise<void>((r) => (changed = r));
    const released = new Promise<void>((r) => (release = r));
    const other = db.transaction(async (tx) => {
      await change(tx);
      changed();
      await released;
    });
    await isChanged;
    const result = write().then(
      () => 'ok' as const,
      (e: unknown): ErrorCode | 'INTERNAL' => (isAppError(e) ? e.code : 'INTERNAL'),
    );
    await untilAWriteWaitsOnALock();
    release();
    await other;
    return result;
  }

  const closeDebate = (debateId: string) => (tx: Tx) =>
    tx.update(debates).set({ status: 'closed' }).where(eq(debates.id, debateId));

  it('a debate closed mid-request rejects the write (vote, mind change)', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const voter = await makeUser(db);
    expect(await raceWith(closeDebate(d), () => castStance(db, { userId: voter, debateId: d, side: 'A' }))).toBe(
      'DEBATE_CLOSED',
    );

    const d2 = await makeDebate(db, await makeUser(db));
    const author = await makeVoter(db, d2, 'B');
    const arg = await makeArgument(db, { debateId: d2, authorId: author, side: 'B' });
    const me = await makeVoter(db, d2, 'A');
    expect(
      await raceWith(closeDebate(d2), () => changeMind(db, { userId: me, debateId: d2, creditedArgumentId: arg })),
    ).toBe('DEBATE_CLOSED');

    expect(await reconcileCounters(db)).toEqual({ debates: [], arguments: [], users: [] });
  }, CONCURRENCY_TEST_TIMEOUT_MS);

  it('a post hidden by moderation mid-request gets no credit (NOT_FOUND)', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const author = await makeVoter(db, d, 'B');
    const arg = await makeArgument(db, { debateId: d, authorId: author, side: 'B' });
    const me = await makeVoter(db, d, 'A');

    // Moderation hide, in the agreed lock order: debate row first, then the argument.
    const hide = async (tx: Tx) => {
      await tx
        .update(debates)
        .set({ argumentCount: sql`${debates.argumentCount} - 1` })
        .where(eq(debates.id, d));
      await tx.update(argumentsTable).set({ status: 'hidden' }).where(eq(argumentsTable.id, arg));
    };
    expect(await raceWith(hide, () => changeMind(db, { userId: me, debateId: d, creditedArgumentId: arg }))).toBe(
      'NOT_FOUND',
    );

    const [row] = await db.select().from(argumentsTable).where(eq(argumentsTable.id, arg));
    expect(row!.persuadedCount).toBe(0);
    expect(await reconcileCounters(db)).toEqual({ debates: [], arguments: [], users: [] });
  }, CONCURRENCY_TEST_TIMEOUT_MS);
});

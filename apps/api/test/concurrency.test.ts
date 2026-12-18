import { argumentsTable, debates, reconcileCounters, users, type Db } from '@consensus/db';
import { isAppError } from '@consensus/shared';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { changeMind } from '../src/services/mindChange';
import { castStance } from '../src/services/vote';
import { makeArgument, makeDebate, makeUser, makeVoter, startTestDb, type TestDb } from './testDb';

let t: TestDb;
let db: Db;

beforeAll(async () => {
  t = await startTestDb();
  db = t.db;
}, 180_000);
afterAll(() => t?.stop());

describe('concurrency', () => {
  it('100 concurrent mind changes on one debate leave correct counts', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const authorB = await makeVoter(db, d, 'B');
    const argB = await makeArgument(db, { debateId: d, authorId: authorB, side: 'B' });
    const voters = await Promise.all(Array.from({ length: 100 }, () => makeVoter(db, d, 'A')));

    const results = await Promise.allSettled(
      voters.map((userId) => changeMind(db, { userId, debateId: d, creditedArgumentId: argB })),
    );
    expect(results.filter((r) => r.status === 'rejected')).toEqual([]);

    const [deb] = await db.select().from(debates).where(eq(debates.id, d));
    expect(deb).toMatchObject({ votesA: 0, votesB: 101, changesToA: 0, changesToB: 100 });
    const [arg] = await db.select().from(argumentsTable).where(eq(argumentsTable.id, argB));
    expect(arg!.persuadedCount).toBe(100);
    const [author] = await db.select().from(users).where(eq(users.id, authorB));
    expect(author!.persuadedCount).toBe(100);

    expect(await reconcileCounters(db)).toEqual({ debates: [], arguments: [], users: [] });
  }, 60_000);

  it('one user firing 10 mind changes at once: exactly one wins', async () => {
    const d = await makeDebate(db, await makeUser(db));
    const args = await Promise.all(
      Array.from({ length: 10 }, async () => {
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
    expect(codes).toHaveLength(9);
    // After the winner flips me to B, the rest hit the cooldown or the side check; either is a correct refusal.
    expect(codes.every((c) => c === 'COOLDOWN_ACTIVE' || c === 'WRONG_SIDE_CREDIT')).toBe(true);

    expect(await reconcileCounters(db)).toEqual({ debates: [], arguments: [], users: [] });
  }, 60_000);
});

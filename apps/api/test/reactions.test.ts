import { debates, reconcileCounters, type Db } from '@consensus/db';
import { isAppError, type ErrorCode } from '@consensus/shared';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { setHelpful } from '../src/services/reactions';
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

beforeAll(async () => {
  t = await startTestDb();
  db = t.db;
}, CONTAINER_START_TIMEOUT_MS);
afterAll(() => t?.stop());

async function expectCode(p: Promise<unknown>, code: ErrorCode) {
  const err = await p.then(
    () => null,
    (e: unknown) => e,
  );
  expect(isAppError(err) ? err.code : err).toBe(code);
}

/** A debate with one side-A argument by a voter. */
async function setup() {
  const d = await makeDebate(db, await makeUser(db));
  const author = await makeVoter(db, d, 'A');
  const arg = await makeArgument(db, { debateId: d, authorId: author, side: 'A' });
  return { d, author, arg };
}

describe('helpful reactions', () => {
  it('PUT/DELETE are idempotent and keep helpful_count exact', async () => {
    const { d, arg } = await setup();
    const u = await makeVoter(db, d, 'B'); // either side may mark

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
    expect(await reconcileCounters(db)).toEqual({ debates: [], arguments: [], users: [] });
  });

  it('marking needs a vote in that debate (NO_STANCE); a vote elsewhere does not count', async () => {
    const { arg } = await setup();
    const u = await makeUser(db);
    await expectCode(setHelpful(db, { userId: u, argumentId: arg, on: true }), 'NO_STANCE');
    const elsewhere = await makeDebate(db, await makeUser(db));
    await makeVoter(db, elsewhere, 'A');
    await expectCode(setHelpful(db, { userId: u, argumentId: arg, on: true }), 'NO_STANCE');
  });

  it('you may mark your own post', async () => {
    const { author, arg } = await setup();
    expect((await setHelpful(db, { userId: author, argumentId: arg, on: true })).helpfulCount).toBe(1);
  });

  it('BLOCKED either way when marking; unmarking still works', async () => {
    const { d, author, arg } = await setup();
    const u = await makeVoter(db, d, 'B');
    await setHelpful(db, { userId: u, argumentId: arg, on: true });

    await makeBlock(db, author, u); // the author blocks me after I marked
    await expectCode(setHelpful(db, { userId: u, argumentId: arg, on: true }), 'BLOCKED');
    expect((await setHelpful(db, { userId: u, argumentId: arg, on: false })).helpfulCount).toBe(0);

    const other = await setup();
    const v = await makeVoter(db, other.d, 'B');
    await makeBlock(db, v, other.author); // I blocked the author
    await expectCode(setHelpful(db, { userId: v, argumentId: other.arg, on: true }), 'BLOCKED');
  });

  it('hidden post → NOT_FOUND; locked → DEBATE_LOCKED; closed → DEBATE_CLOSED', async () => {
    const { d, author, arg } = await setup();
    const hidden = await makeArgument(db, { debateId: d, authorId: author, side: 'A', status: 'hidden' });
    await expectCode(setHelpful(db, { userId: author, argumentId: hidden, on: true }), 'NOT_FOUND');
    await db.update(debates).set({ status: 'locked' }).where(eq(debates.id, d));
    await expectCode(setHelpful(db, { userId: author, argumentId: arg, on: true }), 'DEBATE_LOCKED');
    await db.update(debates).set({ status: 'closed' }).where(eq(debates.id, d));
    await expectCode(setHelpful(db, { userId: author, argumentId: arg, on: true }), 'DEBATE_CLOSED');
  });
});

import { debates, stances, type Db } from '@consensus/db';
import { AppError, type Side, type StanceResponse } from '@consensus/shared';
import { sql } from 'drizzle-orm';
import { assertDebateWritable, countsColumns, debateChangedMidWrite, isOpenDebate } from './debateGuard';
import { publish } from './events';

/**
 * §2.1–2.2: first vote only, permanent. Switching sides goes through mind change.
 * Inserts the stance and bumps votes_a / votes_b in one transaction.
 */
export async function castStance(
  db: Db,
  input: { userId: string; debateId: string; side: Side },
): Promise<StanceResponse> {
  const { userId, debateId, side } = input;

  const counts = await db.transaction(async (tx) => {
    await assertDebateWritable(tx, debateId);

    const inserted = await tx
      .insert(stances)
      .values({ userId, debateId, side })
      .onConflictDoNothing()
      .returning({ side: stances.side });
    if (inserted.length === 0) {
      throw new AppError('ALREADY_VOTED', 'You already voted. Only an argument can change your side.');
    }

    const bump = side === 'A' ? { votesA: sql`${debates.votesA} + 1` } : { votesB: sql`${debates.votesB} + 1` };
    const [row] = await tx.update(debates).set(bump).where(isOpenDebate(debateId)).returning(countsColumns);
    if (!row) return debateChangedMidWrite(tx, debateId);
    return row;
  });

  await publish(debateId, { type: 'counts.updated', debateId, counts });
  return { debateId, myStance: side, counts };
}

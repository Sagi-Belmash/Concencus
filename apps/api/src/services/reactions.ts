import { argumentsTable, reactions, type Db, type Tx } from '@consensus/db';
import { AppError, type HelpfulResponse } from '@consensus/shared';
import { and, eq, sql } from 'drizzle-orm';
import { assertDebateWritable } from './debateGuard';

async function loadVisiblePost(tx: Tx, argumentId: string) {
  const [post] = await tx
    .select({ debateId: argumentsTable.debateId })
    .from(argumentsTable)
    .where(and(eq(argumentsTable.id, argumentId), eq(argumentsTable.status, 'visible')));
  if (!post) throw new AppError('NOT_FOUND', 'Argument not found');
  // Share lock: a close/lock waits for this reaction to commit (no update of the debate row here).
  await assertDebateWritable(tx, post.debateId, { lock: 'share' });
}

/**
 * "Strong point" toggle. PUT = on, DELETE = off. helpful_count changes only when a row
 * was really inserted/deleted, so repeated calls are no-ops.
 */
export async function setHelpful(
  db: Db,
  input: { userId: string; argumentId: string; on: boolean },
): Promise<HelpfulResponse> {
  const { userId, argumentId, on } = input;

  return db.transaction(async (tx) => {
    await loadVisiblePost(tx, argumentId);

    const changed = on
      ? await tx
          .insert(reactions)
          .values({ userId, argumentId, kind: 'helpful' })
          .onConflictDoNothing()
          .returning({ userId: reactions.userId })
      : await tx
          .delete(reactions)
          .where(
            and(eq(reactions.userId, userId), eq(reactions.argumentId, argumentId), eq(reactions.kind, 'helpful')),
          )
          .returning({ userId: reactions.userId });

    const delta = changed.length === 0 ? 0 : on ? 1 : -1;
    const [row] =
      delta === 0
        ? await tx
            .select({ helpfulCount: argumentsTable.helpfulCount })
            .from(argumentsTable)
            .where(eq(argumentsTable.id, argumentId))
        : await tx
            .update(argumentsTable)
            .set({ helpfulCount: sql`${argumentsTable.helpfulCount} + ${delta}` })
            .where(eq(argumentsTable.id, argumentId))
            .returning({ helpfulCount: argumentsTable.helpfulCount });
    if (!row) throw new AppError('NOT_FOUND', 'Argument not found');

    return { argumentId, helpfulCount: row.helpfulCount, markedHelpful: on };
  });
}

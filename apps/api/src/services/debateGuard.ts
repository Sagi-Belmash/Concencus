import { debates, type Tx } from '@consensus/db';
import { AppError } from '@consensus/shared';
import { eq, sql } from 'drizzle-orm';

/**
 * Every write on a debate (§2.10): it must exist, not be removed, locked or closed.
 * `ends_at` is checked here too, so a debate is read-only even before the close job runs.
 */
export async function assertDebateWritable(tx: Tx, debateId: string) {
  const [row] = await tx
    .select({
      status: debates.status,
      ended: sql<boolean>`coalesce(${debates.endsAt} <= now(), false)`,
    })
    .from(debates)
    .where(eq(debates.id, debateId));

  if (!row || row.status === 'removed') throw new AppError('NOT_FOUND', 'Debate not found');
  if (row.status === 'locked') throw new AppError('DEBATE_LOCKED', 'This debate is locked');
  if (row.status === 'closed' || row.ended) throw new AppError('DEBATE_CLOSED', 'This debate is closed');
}

/** Public counters, in the shape of `debateCountsSchema`. */
export const countsColumns = {
  votesA: debates.votesA,
  votesB: debates.votesB,
  changesToA: debates.changesToA,
  changesToB: debates.changesToB,
  argumentCount: debates.argumentCount,
};

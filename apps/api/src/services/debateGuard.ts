import { debates, type Tx } from '@consensus/db';
import { AppError } from '@consensus/shared';
import { and, eq, sql } from 'drizzle-orm';

/**
 * Every write on a debate (§2.10): it must exist, not be removed, locked or closed.
 * `ends_at` is checked here too, so a debate is read-only even before the close job runs.
 * `lock: 'share'` holds the debate row until commit, so a close/lock can't slip in after
 * the check. Use it only when the transaction does NOT later update the debate row
 * (share then update deadlocks); writers that update it use `isOpenDebate` in that update.
 *
 * Lock order for every lane: debates → arguments → users (by id).
 */
export async function assertDebateWritable(tx: Tx, debateId: string, opts: { lock?: 'share' } = {}) {
  const query = tx
    .select({
      status: debates.status,
      ended: sql<boolean>`coalesce(${debates.endsAt} <= now(), false)`,
    })
    .from(debates)
    .where(eq(debates.id, debateId));
  const [row] = opts.lock === 'share' ? await query.for('share') : await query;

  if (!row || row.status === 'removed') throw new AppError('NOT_FOUND', 'Debate not found');
  if (row.status === 'locked') throw new AppError('DEBATE_LOCKED', 'This debate is locked');
  if (row.status === 'closed' || row.ended) throw new AppError('DEBATE_CLOSED', 'This debate is closed');
}

/** WHERE clause for counter updates: the row only matches while the debate is still writable. */
export function isOpenDebate(debateId: string) {
  return and(
    eq(debates.id, debateId),
    eq(debates.status, 'open'),
    sql`(${debates.endsAt} is null or ${debates.endsAt} > now())`,
  );
}

/** The counter update matched no row: the debate closed/locked mid-request. Throw the right code. */
export async function debateChangedMidWrite(tx: Tx, debateId: string): Promise<never> {
  await assertDebateWritable(tx, debateId);
  throw new AppError('DEBATE_CLOSED', 'This debate is closed');
}

/** Public counters, in the shape of `debateCountsSchema`. */
export const countsColumns = {
  votesA: debates.votesA,
  votesB: debates.votesB,
  changesToA: debates.changesToA,
  changesToB: debates.changesToB,
  argumentCount: debates.argumentCount,
};

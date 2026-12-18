import { argumentsTable, debates, mindChanges, stances, type Db, type Tx } from '@consensus/db';
import {
  AppError,
  EDIT_WINDOW_MS,
  MIND_CHANGE_COOLDOWN_MS,
  winnerOf,
  type DebateDetail,
  type DebateResult,
  type Side,
} from '@consensus/shared';
import { and, asc, desc, eq, gt, isNull, max, ne, sql } from 'drizzle-orm';
import { selectArguments, toArgument } from './argumentView';
import { selectDebates, toSummary, type DebateRowView } from './debateView';
import { notBlockedWith } from './viewer';

/** Viewer's own side + when they may change their mind again. Private: never anyone else's. */
async function viewerState(db: Db | Tx, debateId: string, viewerId: string | null) {
  if (!viewerId) return { myStance: null, nextMindChangeAt: null };
  const [stance] = await db
    .select({ side: stances.side })
    .from(stances)
    .where(and(eq(stances.userId, viewerId), eq(stances.debateId, debateId)));
  if (!stance) return { myStance: null, nextMindChangeAt: null };

  const [last] = await db
    .select({ at: max(mindChanges.createdAt) })
    .from(mindChanges)
    .where(and(eq(mindChanges.userId, viewerId), eq(mindChanges.debateId, debateId)));
  const next = last?.at ? new Date(last.at.getTime() + MIND_CHANGE_COOLDOWN_MS) : null;
  return {
    myStance: stance.side as Side,
    nextMindChangeAt: next && next.getTime() > Date.now() ? next.toISOString() : null,
  };
}

/** §2.10 result card: final split, winner, minds changed, most persuasive post. */
async function resultOf(db: Db | Tx, row: DebateRowView, viewerId: string | null): Promise<DebateResult> {
  const [best] = await selectArguments(db, viewerId)
    .where(
      and(
        eq(argumentsTable.debateId, row.id),
        eq(argumentsTable.status, 'visible'),
        gt(argumentsTable.persuadedCount, 0),
        notBlockedWith(viewerId, argumentsTable.authorId),
      ),
    )
    .orderBy(desc(argumentsTable.persuadedCount), asc(argumentsTable.createdAt), asc(argumentsTable.id))
    .limit(1);
  return {
    votesA: row.votesA,
    votesB: row.votesB,
    winner: winnerOf(row.votesA, row.votesB),
    mindsChanged: row.changesToA + row.changesToB,
    mostPersuasive: best ? toArgument(best, viewerId) : null,
    // No closed_at column: ends_at is when it closed. Closed without an end date → time of this read.
    closedAt: (row.endsAt && row.endsAt.getTime() <= Date.now() ? row.endsAt : new Date()).toISOString(),
  };
}

/** Visible top-level arguments per side, counted like the viewer's argument lists (blocks hidden). */
async function sideArgumentCounts(db: Db | Tx, debateId: string, viewerId: string | null) {
  const [row] = await db
    .select({
      a: sql<number>`count(*) filter (where ${argumentsTable.authorSide} = 'A')::int`,
      b: sql<number>`count(*) filter (where ${argumentsTable.authorSide} = 'B')::int`,
    })
    .from(argumentsTable)
    .where(
      and(
        eq(argumentsTable.debateId, debateId),
        isNull(argumentsTable.parentId),
        eq(argumentsTable.status, 'visible'),
        notBlockedWith(viewerId, argumentsTable.authorId),
      ),
    );
  return { argumentCountA: row?.a ?? 0, argumentCountB: row?.b ?? 0 };
}

/** Builds a DebateDetail from a loaded row (also used by create/edit responses). */
export async function toDetail(db: Db | Tx, row: DebateRowView, viewerId: string | null): Promise<DebateDetail> {
  const summary = toSummary(row);
  const editableUntil = row.createdAt.getTime() + EDIT_WINDOW_MS;
  return {
    ...summary,
    description: row.description,
    editedAt: row.editedAt?.toISOString() ?? null,
    ...(await viewerState(db, row.id, viewerId)),
    editableUntil: new Date(editableUntil).toISOString(),
    ...(await sideArgumentCounts(db, row.id, viewerId)),
    labelsLocked: row.votesA + row.votesB > 0 || Date.now() >= editableUntil,
    isMine: viewerId !== null && row.authorId === viewerId,
    result: summary.status === 'closed' ? await resultOf(db, row, viewerId) : null,
  };
}

/** Loads one debate row (not removed). */
export async function loadDebateRow(db: Db | Tx, debateId: string): Promise<DebateRowView> {
  const [row] = await selectDebates(db).where(and(eq(debates.id, debateId), ne(debates.status, 'removed')));
  if (!row) throw new AppError('NOT_FOUND', 'Debate not found');
  return row;
}

/** GET /debates/:id */
export async function getDebate(db: Db, debateId: string, viewerId: string | null): Promise<DebateDetail> {
  return toDetail(db, await loadDebateRow(db, debateId), viewerId);
}

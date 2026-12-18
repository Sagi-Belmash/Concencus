import { categories, debates, type Db } from '@consensus/db';
import {
  AppError,
  DAILY_DEBATE_LIMIT,
  EDIT_WINDOW_MS,
  END_OPTION_MS,
  type CreateDebateBody,
  type DebateDetail,
  type PatchDebateBody,
} from '@consensus/shared';
import { and, eq, gt, sql } from 'drizzle-orm';
import { loadDebateRow, toDetail } from './debateDetail';
import { debateEnded } from './debateView';
import { setDebateTags } from './tags';

const ms = (n: number) => sql.raw(`interval '${n} milliseconds'`);
const EDIT_WINDOW = ms(EDIT_WINDOW_MS);
const DAY = sql.raw(`interval '24 hours'`);

/** Blank description = none. */
const cleanDescription = (d: string | null | undefined) => (d ? d : null);

/**
 * POST /debates. §2.8: max DAILY_DEBATE_LIMIT per user per rolling 24 h. The advisory lock
 * on the user id makes two creates at once count one after the other.
 */
export async function createDebate(db: Db, userId: string, body: CreateDebateBody): Promise<DebateDetail> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`debate-create:${userId}`}, 0))`);

    const [today] = await tx
      .select({ n: sql<number>`count(*)::int` })
      .from(debates)
      .where(and(eq(debates.authorId, userId), gt(debates.createdAt, sql`now() - ${DAY}`)));
    if ((today?.n ?? 0) >= DAILY_DEBATE_LIMIT) {
      throw new AppError('DAILY_LIMIT', `You can start ${DAILY_DEBATE_LIMIT} debates a day.`);
    }

    const [category] = await tx.select({ id: categories.id }).from(categories).where(eq(categories.id, body.categoryId));
    if (!category) throw new AppError('VALIDATION', 'Unknown category');

    const endMs = END_OPTION_MS[body.endsIn];
    const [row] = await tx
      .insert(debates)
      .values({
        authorId: userId,
        categoryId: body.categoryId,
        title: body.title,
        description: cleanDescription(body.description),
        sideALabel: body.sideALabel,
        sideBLabel: body.sideBLabel,
        endsAt: endMs === null ? null : sql`now() + ${ms(endMs)}`,
      })
      .returning({ id: debates.id });
    if (!row) throw new Error('debate: insert returned no row');
    await setDebateTags(tx, row.id, body.tags);
    return toDetail(tx, await loadDebateRow(tx, row.id), userId);
  });
}

const sameLabel = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/**
 * PATCH /debates/:id. §2.9: author only, within 10 min of creation (title, description, tags). Side labels only while
 * the debate has no votes. The row is locked first, so a vote can't land between check and write.
 */
export async function patchDebate(
  db: Db,
  input: { userId: string; debateId: string; body: PatchDebateBody },
): Promise<DebateDetail> {
  const { userId, debateId, body } = input;
  return db.transaction(async (tx) => {
    const [cur] = await tx
      .select({
        authorId: debates.authorId,
        status: debates.status,
        ended: debateEnded,
        inWindow: sql<boolean>`${debates.createdAt} + ${EDIT_WINDOW} > now()`,
        votes: sql<number>`${debates.votesA} + ${debates.votesB}`,
        sideALabel: debates.sideALabel,
        sideBLabel: debates.sideBLabel,
      })
      .from(debates)
      .where(eq(debates.id, debateId))
      .for('update');
    if (!cur || cur.status === 'removed') throw new AppError('NOT_FOUND', 'Debate not found');
    if (cur.authorId !== userId) throw new AppError('FORBIDDEN', 'Only the author can edit this debate.');
    if (cur.status === 'locked') throw new AppError('DEBATE_LOCKED', 'This debate is locked');
    if (cur.status === 'closed' || cur.ended) throw new AppError('DEBATE_CLOSED', 'This debate is closed');
    if (!cur.inWindow) throw new AppError('EDIT_WINDOW_PASSED', 'Debates can only be edited for 10 minutes.');

    const labels = body.sideALabel !== undefined || body.sideBLabel !== undefined;
    if (labels && cur.votes > 0) {
      throw new AppError('FORBIDDEN', 'Side labels are locked after the first vote.'); // Dev 1 decision
    }
    const nextA = body.sideALabel ?? cur.sideALabel;
    const nextB = body.sideBLabel ?? cur.sideBLabel;
    if (labels && sameLabel(nextA, nextB)) {
      throw new AppError('VALIDATION', 'Side labels must be different', { field: 'sideBLabel' });
    }

    const [updated] = await tx
      .update(debates)
      .set({
        ...(body.title !== undefined ? { title: body.title } : {}),
        ...(body.description !== undefined ? { description: cleanDescription(body.description) } : {}),
        ...(labels ? { sideALabel: nextA, sideBLabel: nextB } : {}),
        editedAt: sql`now()`,
      })
      // Belt and braces: the same rules again in the WHERE.
      .where(
        and(
          eq(debates.id, debateId),
          sql`${debates.createdAt} + ${EDIT_WINDOW} > now()`,
          labels ? sql`${debates.votesA} + ${debates.votesB} = 0` : undefined,
        ),
      )
      .returning({ id: debates.id });
    if (!updated) throw new AppError('EDIT_WINDOW_PASSED', 'Debates can only be edited for 10 minutes.');
    // Tags replace the whole set, and stay editable after the first vote (only labels lock).
    if (body.tags !== undefined) await setDebateTags(tx, debateId, body.tags);
    return toDetail(tx, await loadDebateRow(tx, debateId), userId);
  });
}

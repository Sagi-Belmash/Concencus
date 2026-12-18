import { argumentsTable, debates, mindChanges, stances, users, type Db } from '@consensus/db';
import {
  AppError,
  MIND_CHANGE_COOLDOWN_MS,
  otherSide,
  type MindChangeResponse,
} from '@consensus/shared';
import { and, asc, eq, inArray, sql, type SQL } from 'drizzle-orm';
import { getTableConfig } from 'drizzle-orm/pg-core';
import { assertNotBlocked } from './blocks';
import { assertDebateWritable, countsColumns, debateChangedMidWrite, isOpenDebate } from './debateGuard';
import { publish } from './events';

const COOLDOWN = sql.raw(`interval '${MIND_CHANGE_COOLDOWN_MS} milliseconds'`);

/** Postgres SQLSTATE for unique_violation. */
const PG_UNIQUE_VIOLATION = '23505';

/** Name of the unique (user_id, credited_argument_id) index, read from the Drizzle schema. */
const CREDIT_UNIQUE_INDEX = (() => {
  const name = getTableConfig(mindChanges).indexes.find(
    (i) => i.config.unique && i.config.columns.some((c) => 'name' in c && c.name === mindChanges.creditedArgumentId.name),
  )?.config.name;
  if (!name) throw new Error('mind_changes: unique (user_id, credited_argument_id) index not found in schema');
  return name;
})();

/** A timestamptz as an ISO-8601 UTC string, the format of `timestampSchema`. */
const isoUtc = (ts: SQL) => sql<string>`to_char((${ts}) at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;

function isCreditUniqueViolation(err: unknown): boolean {
  const e = err as { code?: string; constraint_name?: string; cause?: unknown } | null;
  if (!e) return false;
  if (e.code === PG_UNIQUE_VIOLATION && e.constraint_name === CREDIT_UNIQUE_INDEX) return true;
  return e.cause !== undefined && isCreditUniqueViolation(e.cause);
}

/**
 * §2.3–2.4: the only way to switch sides. One transaction; the stance row is locked
 * FOR UPDATE first, so one user's concurrent requests run one at a time.
 */
export async function changeMind(
  db: Db,
  input: { userId: string; debateId: string; creditedArgumentId: string; note?: string | undefined },
): Promise<MindChangeResponse> {
  const { userId, debateId, creditedArgumentId, note } = input;

  let result;
  try {
    result = await db.transaction(async (tx) => {
      await assertDebateWritable(tx, debateId);

      // 1. Current stance, locked.
      const [stance] = await tx
        .select({ side: stances.side })
        .from(stances)
        .where(and(eq(stances.userId, userId), eq(stances.debateId, debateId)))
        .for('update');
      if (!stance) throw new AppError('NO_STANCE', 'Vote first, then an argument can change your mind.');
      const from = stance.side;
      const to = otherSide(from);

      // 2. Credited post: visible, same debate, not mine, no block either way, from the side I am switching to.
      const [post] = await tx
        .select({ authorId: argumentsTable.authorId, authorSide: argumentsTable.authorSide })
        .from(argumentsTable)
        .where(
          and(
            eq(argumentsTable.id, creditedArgumentId),
            eq(argumentsTable.debateId, debateId),
            eq(argumentsTable.status, 'visible'),
          ),
        );
      if (!post) throw new AppError('NOT_FOUND', 'Argument not found');
      if (post.authorId === userId) throw new AppError('CANNOT_CREDIT_OWN', 'You cannot credit your own post.');
      await assertNotBlocked(tx, userId, post.authorId);
      if (post.authorSide !== to) {
        throw new AppError('WRONG_SIDE_CREDIT', 'Credit an argument from the side you are switching to.');
      }

      // 3. Each argument can be credited once per user, ever.
      const [already] = await tx
        .select({ id: mindChanges.id })
        .from(mindChanges)
        .where(and(eq(mindChanges.userId, userId), eq(mindChanges.creditedArgumentId, creditedArgumentId)));
      if (already) throw new AppError('ALREADY_CREDITED', 'You already credited this argument.');

      // 4. Cooldown: max one mind change per user per debate per 24 h (DB clock).
      const [last] = await tx
        .select({
          retryAt: isoUtc(sql`max(${mindChanges.createdAt}) + ${COOLDOWN}`),
          active: sql<boolean>`coalesce(max(${mindChanges.createdAt}) + ${COOLDOWN} > now(), false)`,
        })
        .from(mindChanges)
        .where(and(eq(mindChanges.userId, userId), eq(mindChanges.debateId, debateId)));
      if (last?.active) {
        throw new AppError('COOLDOWN_ACTIVE', 'You can change your mind once a day per debate.', {
          retryAt: last.retryAt,
        });
      }

      // 5. Effects, counters as col ± 1 only.
      await tx
        .update(stances)
        .set({ side: to, updatedAt: sql`now()` })
        .where(and(eq(stances.userId, userId), eq(stances.debateId, debateId)));

      const move =
        to === 'A'
          ? {
              votesA: sql`${debates.votesA} + 1`,
              votesB: sql`${debates.votesB} - 1`,
              changesToA: sql`${debates.changesToA} + 1`,
            }
          : {
              votesB: sql`${debates.votesB} + 1`,
              votesA: sql`${debates.votesA} - 1`,
              changesToB: sql`${debates.changesToB} + 1`,
            };
      const [counts] = await tx.update(debates).set(move).where(isOpenDebate(debateId)).returning(countsColumns);
      if (!counts) return debateChangedMidWrite(tx, debateId);

      const [change] = await tx
        .insert(mindChanges)
        .values({ userId, debateId, fromSide: from, toSide: to, creditedArgumentId, note: note ?? null })
        .returning({
          at: isoUtc(sql`${mindChanges.createdAt}`),
          nextAt: isoUtc(sql`${mindChanges.createdAt} + ${COOLDOWN}`),
        });

      // Re-check `visible` here: moderation may have hidden the post since step 2.
      // (No lock at step 2: that would take the argument before the debate row.)
      const [credited] = await tx
        .update(argumentsTable)
        .set({ persuadedCount: sql`${argumentsTable.persuadedCount} + 1` })
        .where(and(eq(argumentsTable.id, creditedArgumentId), eq(argumentsTable.status, 'visible')))
        .returning({ persuadedCount: argumentsTable.persuadedCount });
      if (!credited) throw new AppError('NOT_FOUND', 'Argument not found');

      // Lock both user rows in id order first. Without this, X crediting Y in one debate while
      // Y credits X in another takes the rows in opposite order and deadlocks.
      await tx
        .select({ id: users.id })
        .from(users)
        .where(inArray(users.id, [post.authorId, userId]))
        .orderBy(asc(users.id))
        .for('no key update');
      await tx
        .update(users)
        .set({ persuadedCount: sql`${users.persuadedCount} + 1` })
        .where(eq(users.id, post.authorId));
      await tx
        .update(users)
        .set({ mindsChanged: sql`${users.mindsChanged} + 1` })
        .where(eq(users.id, userId));

      if (!change) throw new Error('mind change: expected rows were not written');
      return { from, to, counts, change, creditedPersuadedCount: credited.persuadedCount };
    });
  } catch (err) {
    if (isCreditUniqueViolation(err)) throw new AppError('ALREADY_CREDITED', 'You already credited this argument.');
    throw err;
  }

  const { from, to, counts, change, creditedPersuadedCount } = result;
  await publish(debateId, { type: 'counts.updated', debateId, counts });
  await publish(debateId, {
    type: 'mind.changed',
    debateId,
    toSide: to,
    creditedArgumentId,
    creditedPersuadedCount,
    at: change.at,
  });

  return {
    debateId,
    fromSide: from,
    myStance: to,
    counts,
    creditedArgumentId,
    creditedPersuadedCount,
    nextMindChangeAt: change.nextAt,
  };
}

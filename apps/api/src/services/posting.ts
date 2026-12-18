import { argumentsTable, debates, stances, type Db, type Tx } from '@consensus/db';
import { AppError, MAX_REPLY_DEPTH, type Argument, type Side } from '@consensus/shared';
import { and, eq, sql } from 'drizzle-orm';
import { selectArguments, toArgument } from './argumentView';
import { assertNotBlocked } from './blocks';
import { assertDebateWritable, countsColumns, debateChangedMidWrite, isOpenDebate } from './debateGuard';
import { publish } from './events';
import { assertOwnImage } from './imageKeys';

type PostInput = { userId: string; body: string; imageKey?: string | undefined };

/** §2.5: posting needs a stance; the post keeps that side forever. */
async function currentSide(tx: Tx, userId: string, debateId: string): Promise<Side> {
  const [stance] = await tx
    .select({ side: stances.side })
    .from(stances)
    .where(and(eq(stances.userId, userId), eq(stances.debateId, debateId)));
  if (!stance) throw new AppError('NO_STANCE', 'Vote first, then you can post.');
  return stance.side;
}

/** argument_count +1 for every visible post. First lock in the order debates → arguments → users. */
async function bumpArgumentCount(tx: Tx, debateId: string) {
  const [counts] = await tx
    .update(debates)
    .set({ argumentCount: sql`${debates.argumentCount} + 1` })
    .where(isOpenDebate(debateId))
    .returning(countsColumns);
  if (!counts) return debateChangedMidWrite(tx, debateId);
  return counts;
}

/** No automated moderation (hackathon): images show at once; moderators hide the whole post. */
const imageFields = (imageKey: string | undefined) =>
  imageKey ? { imageKey, imageStatus: 'ok' as const } : { imageKey: null, imageStatus: null };

/** After commit: load the post as the author sees it, then broadcast it without viewer flags. */
async function announce(
  db: Db,
  id: string,
  userId: string,
  counts: Awaited<ReturnType<typeof bumpArgumentCount>>,
): Promise<Argument> {
  const [row] = await selectArguments(db, userId).where(eq(argumentsTable.id, id));
  if (!row) throw new Error('post: inserted row not found');
  const post = toArgument(row, userId);
  const { viewer: _viewer, ...broadcast } = post;
  await publish(post.debateId, { type: 'argument.created', debateId: post.debateId, argument: broadcast });
  await publish(post.debateId, { type: 'counts.updated', debateId: post.debateId, counts });
  return post;
}

/** POST /debates/:id/arguments: a top-level argument (depth 0). */
export async function createArgument(db: Db, input: PostInput & { debateId: string }): Promise<Argument> {
  const { userId, debateId, body, imageKey } = input;
  assertOwnImage(userId, imageKey);
  const { id, counts } = await db.transaction(async (tx) => {
    await assertDebateWritable(tx, debateId);
    const side = await currentSide(tx, userId, debateId);
    const counts = await bumpArgumentCount(tx, debateId);
    const [row] = await tx
      .insert(argumentsTable)
      .values({ debateId, authorId: userId, authorSide: side, body, ...imageFields(imageKey) })
      .returning({ id: argumentsTable.id });
    if (!row) throw new Error('argument: insert returned no row');
    return { id: row.id, counts };
  });
  return announce(db, id, userId, counts);
}

/**
 * POST /arguments/:id/replies. Parent must be visible; no reply across a block (either way).
 * depth = min(parent.depth + 1, 3); root = the thread's top-level argument.
 */
export async function createReply(db: Db, input: PostInput & { parentId: string }): Promise<Argument> {
  const { userId, parentId, body, imageKey } = input;
  assertOwnImage(userId, imageKey);
  const { id, counts } = await db.transaction(async (tx) => {
    const [parent] = await tx
      .select({ debateId: argumentsTable.debateId, authorId: argumentsTable.authorId })
      .from(argumentsTable)
      .where(and(eq(argumentsTable.id, parentId), eq(argumentsTable.status, 'visible')));
    if (!parent) throw new AppError('NOT_FOUND', 'Argument not found');
    const { debateId } = parent;

    await assertDebateWritable(tx, debateId);
    if (parent.authorId !== userId) await assertNotBlocked(tx, userId, parent.authorId);
    const side = await currentSide(tx, userId, debateId);
    const counts = await bumpArgumentCount(tx, debateId);

    // Re-check `visible` under the row lock: moderation may have hidden it meanwhile.
    const [locked] = await tx
      .update(argumentsTable)
      .set({ replyCount: sql`${argumentsTable.replyCount} + 1` })
      .where(and(eq(argumentsTable.id, parentId), eq(argumentsTable.status, 'visible')))
      .returning({ depth: argumentsTable.depth, rootId: argumentsTable.rootId });
    if (!locked) throw new AppError('NOT_FOUND', 'Argument not found');

    const [row] = await tx
      .insert(argumentsTable)
      .values({
        debateId,
        authorId: userId,
        authorSide: side,
        parentId,
        rootId: locked.rootId ?? parentId,
        depth: Math.min(locked.depth + 1, MAX_REPLY_DEPTH),
        body,
        ...imageFields(imageKey),
      })
      .returning({ id: argumentsTable.id });
    if (!row) throw new Error('reply: insert returned no row');
    return { id: row.id, counts };
  });
  return announce(db, id, userId, counts);
}

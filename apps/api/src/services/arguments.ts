import { argumentsTable, debates, type Db } from '@consensus/db';
import {
  AppError,
  ARGUMENT_SCORE_SQL,
  MAX_REPLY_DEPTH,
  type ArgumentSort,
  type ArgumentsPage,
  type ArgumentsQuery,
  type RepliesPage,
} from '@consensus/shared';
import { and, eq, isNull, ne, sql, type SQL } from 'drizzle-orm';
import { selectArguments, toArgument } from './argumentView';
import { afterCursor, decodeCursor, keysetOrder, pageLimit, sortKeyText, toPage, type Keyset } from './cursor';
import { notBlockedWith } from './viewer';

/**
 * §2.14 score as SQL on the joined query: columns qualified with "arguments" (users has
 * created_at and persuaded_count too) and now() frozen at `at`, so pages keep one order.
 */
function argumentScore(at: string): SQL {
  const parts = ARGUMENT_SCORE_SQL.replace(/\b(helpful_count|persuaded_count|created_at)\b/g, '"arguments".$1').split(
    'now()',
  );
  if (parts.length !== 2) throw new Error('ARGUMENT_SCORE_SQL: expected exactly one now()');
  return sql`${sql.raw(parts[0]!)}${at}::timestamptz${sql.raw(parts[1]!)}`;
}

function argumentKeyset(sort: ArgumentSort, at: string): Keyset {
  switch (sort) {
    case 'top':
      return { expr: argumentScore(at), type: 'float8', dir: 'desc' };
    case 'new':
      return { expr: sql`${argumentsTable.createdAt}`, type: 'timestamptz', dir: 'desc' };
    case 'persuasive':
      return { expr: sql`${argumentsTable.persuadedCount}`, type: 'int', dir: 'desc' };
  }
}

/** Visible, not blocked either way: what a viewer may read. */
const readable = (viewerId: string | null) =>
  and(eq(argumentsTable.status, 'visible'), notBlockedWith(viewerId, argumentsTable.authorId));

async function assertDebateReadable(db: Db, debateId: string) {
  const [row] = await db
    .select({ id: debates.id })
    .from(debates)
    .where(and(eq(debates.id, debateId), ne(debates.status, 'removed')));
  if (!row) throw new AppError('NOT_FOUND', 'Debate not found');
}

/** GET /debates/:id/arguments?side=&sort=: top-level arguments of one side. */
export async function listArguments(
  db: Db,
  debateId: string,
  query: ArgumentsQuery,
  viewerId: string | null,
): Promise<ArgumentsPage> {
  await assertDebateReadable(db, debateId);
  const cursor = decodeCursor(query.cursor);
  const at = cursor?.at ?? new Date().toISOString();
  const keyset = argumentKeyset(query.sort, at);
  const limit = pageLimit(query.limit);

  const rows = await selectArguments(db, viewerId, sortKeyText(keyset))
    .where(
      and(
        eq(argumentsTable.debateId, debateId),
        isNull(argumentsTable.parentId),
        eq(argumentsTable.authorSide, query.side),
        readable(viewerId),
        afterCursor(keyset, argumentsTable.id, cursor),
      ),
    )
    .orderBy(...keysetOrder(keyset, argumentsTable.id))
    .limit(limit + 1);

  return toPage(rows, limit, (r) => toArgument(r, viewerId), query.sort === 'top' ? at : undefined);
}

/**
 * Ids of readable posts up to MAX_REPLY_DEPTH levels below `rootId`. The walk stops at
 * hidden posts and at authors blocked either way, so their subtree is left out too.
 */
function descendantIds(rootId: string, viewerId: string | null): SQL {
  const blocked = viewerId
    ? sql`and not exists (select 1 from blocks b
        where (b.blocker_id = ${viewerId} and b.blocked_id = a.author_id)
           or (b.blocker_id = a.author_id and b.blocked_id = ${viewerId}))`
    : sql``;
  return sql`(
    with recursive tree(id, lvl) as (
      select ${rootId}::uuid, 0
      union all
      select a.id, tree.lvl + 1 from arguments a join tree on a.parent_id = tree.id
      where tree.lvl < ${MAX_REPLY_DEPTH} and a.status = 'visible' ${blocked}
    )
    select id from tree where lvl > 0)`;
}

const oldestFirst: Keyset = { expr: sql`${argumentsTable.createdAt}`, type: 'timestamptz', dir: 'asc' };

/**
 * GET /arguments/:id/replies: descendants of :id up to 3 levels below it, flattened,
 * oldest first (a parent always comes before its replies). Clients nest by parentId.
 */
export async function listReplies(
  db: Db,
  parentId: string,
  query: { cursor?: string | undefined; limit?: number | undefined },
  viewerId: string | null,
): Promise<RepliesPage> {
  const [parent] = await selectArguments(db, viewerId)
    .innerJoin(debates, eq(debates.id, argumentsTable.debateId))
    .where(and(eq(argumentsTable.id, parentId), ne(debates.status, 'removed'), readable(viewerId)));
  if (!parent) throw new AppError('NOT_FOUND', 'Argument not found');

  const cursor = decodeCursor(query.cursor);
  const limit = pageLimit(query.limit);
  const rows = await selectArguments(db, viewerId, sortKeyText(oldestFirst))
    .where(
      and(
        sql`${argumentsTable.id} in ${descendantIds(parentId, viewerId)}`,
        afterCursor(oldestFirst, argumentsTable.id, cursor),
      ),
    )
    .orderBy(...keysetOrder(oldestFirst, argumentsTable.id))
    .limit(limit + 1);

  return { ...toPage(rows, limit, (r) => toArgument(r, viewerId)), parent: toArgument(parent, viewerId) };
}

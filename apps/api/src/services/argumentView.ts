import { argumentsTable, stances, users, type Db, type Tx } from '@consensus/db';
import type { Argument, Side } from '@consensus/shared';
import { and, eq, sql, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { publicUrl, toUserRef, userRefColumns } from './userRef';

/** The author's stance today, to spot "author later changed their mind" (§2.6). */
const authorStance = alias(stances, 'author_stance');

const viewerFlag = (viewerId: string | null, exists: (viewer: string) => SQL<boolean>) =>
  viewerId ? exists(viewerId) : sql<boolean>`false`;

function argumentColumns(viewerId: string | null, sortKey: SQL<string>) {
  return {
    id: argumentsTable.id,
    debateId: argumentsTable.debateId,
    parentId: argumentsTable.parentId,
    rootId: argumentsTable.rootId,
    depth: argumentsTable.depth,
    authorSide: argumentsTable.authorSide,
    body: argumentsTable.body,
    imageKey: argumentsTable.imageKey,
    imageStatus: argumentsTable.imageStatus,
    helpfulCount: argumentsTable.helpfulCount,
    persuadedCount: argumentsTable.persuadedCount,
    replyCount: argumentsTable.replyCount,
    createdAt: argumentsTable.createdAt,
    editedAt: argumentsTable.editedAt,
    ...userRefColumns,
    authorCurrentSide: authorStance.side,
    markedHelpful: viewerFlag(
      viewerId,
      (v) => sql<boolean>`exists (select 1 from reactions r
        where r.argument_id = ${argumentsTable.id} and r.user_id = ${v} and r.kind = 'helpful')`,
    ),
    credited: viewerFlag(
      viewerId,
      (v) => sql<boolean>`exists (select 1 from mind_changes m
        where m.credited_argument_id = ${argumentsTable.id} and m.user_id = ${v})`,
    ),
    sortKey,
  };
}

/**
 * `select ... from arguments` joined with everything an Argument needs.
 * Add where / orderBy / limit on the result. `sortKey` is for cursors (pass sql`''` if unused).
 */
export function selectArguments(db: Db | Tx, viewerId: string | null, sortKey: SQL<string> = sql<string>`''`) {
  return db
    .select(argumentColumns(viewerId, sortKey))
    .from(argumentsTable)
    .innerJoin(users, eq(users.id, argumentsTable.authorId))
    .leftJoin(
      authorStance,
      and(eq(authorStance.userId, argumentsTable.authorId), eq(authorStance.debateId, argumentsTable.debateId)),
    )
    .$dynamic();
}

export type ArgumentRowView = Awaited<ReturnType<typeof selectArguments>>[number];

export function toArgument(row: ArgumentRowView, viewerId: string | null): Argument {
  const changed: boolean = row.authorCurrentSide !== null && row.authorCurrentSide !== (row.authorSide as Side);
  return {
    id: row.id,
    debateId: row.debateId,
    parentId: row.parentId,
    rootId: row.rootId ?? row.id,
    depth: row.depth,
    author: toUserRef(row),
    authorSide: row.authorSide,
    authorChangedSide: changed,
    body: row.body,
    imageUrl: row.imageStatus === 'ok' ? publicUrl(row.imageKey) : null,
    helpfulCount: row.helpfulCount,
    persuadedCount: row.persuadedCount,
    replyCount: row.replyCount,
    createdAt: row.createdAt.toISOString(),
    editedAt: row.editedAt?.toISOString() ?? null,
    viewer: {
      markedHelpful: Boolean(row.markedHelpful),
      credited: Boolean(row.credited),
      isMine: viewerId !== null && row.authorId === viewerId,
    },
  };
}

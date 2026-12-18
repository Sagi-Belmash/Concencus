import { categories, debates, debateTags, tags, users, type Db, type Tx } from '@consensus/db';
import type { DebateStatus, DebateSummary } from '@consensus/shared';
import { eq, sql, type SQL } from 'drizzle-orm';
import { toUserRef, userRefColumns } from './userRef';

/** Past ends_at but the close job hasn't run yet: still closed for readers (§2.10). */
export const debateEnded = sql<boolean>`coalesce(${debates.endsAt} <= now(), false)`;

/**
 * The debate's hashtags, sorted by code point (same as the mocks). A correlated subquery,
 * so every select keeps its joins. Cast to text[]: postgres-js can't parse citext[].
 */
export const debateTagNames = sql<string[]>`coalesce((
  select array_agg(${tags.name}::text order by ${tags.name}::text collate "C")
  from ${debateTags} join ${tags} on ${tags.id} = ${debateTags.tagId}
  where ${debateTags.debateId} = ${debates.id}
), '{}')`;

function summaryColumns(sortKey: SQL<string>) {
  return {
    id: debates.id,
    title: debates.title,
    description: debates.description,
    editedAt: debates.editedAt,
    sideALabel: debates.sideALabel,
    sideBLabel: debates.sideBLabel,
    status: debates.status,
    ended: debateEnded,
    endsAt: debates.endsAt,
    createdAt: debates.createdAt,
    votesA: debates.votesA,
    votesB: debates.votesB,
    changesToA: debates.changesToA,
    changesToB: debates.changesToB,
    argumentCount: debates.argumentCount,
    categoryId: categories.id,
    categorySlug: categories.slug,
    categoryName: categories.name,
    tags: debateTagNames,
    ...userRefColumns,
    sortKey,
  };
}

/** `select ... from debates` joined with author + category. Add where / orderBy / limit. */
export function selectDebates(db: Db | Tx, sortKey: SQL<string> = sql<string>`''`) {
  return db
    .select(summaryColumns(sortKey))
    .from(debates)
    .innerJoin(users, eq(users.id, debates.authorId))
    .leftJoin(categories, eq(categories.id, debates.categoryId))
    .$dynamic();
}

export type DebateRowView = Awaited<ReturnType<typeof selectDebates>>[number];

export function effectiveStatus(row: { status: string; ended: boolean }): DebateStatus {
  if (row.status === 'open' && row.ended) return 'closed';
  return row.status as DebateStatus;
}

export function toSummary(row: DebateRowView): DebateSummary {
  const counts = {
    votesA: row.votesA,
    votesB: row.votesB,
    changesToA: row.changesToA,
    changesToB: row.changesToB,
    argumentCount: row.argumentCount,
  };
  return {
    id: row.id,
    title: row.title,
    sideALabel: row.sideALabel,
    sideBLabel: row.sideBLabel,
    category:
      row.categoryId !== null && row.categorySlug !== null && row.categoryName !== null
        ? { id: row.categoryId, slug: row.categorySlug, name: row.categoryName }
        : null,
    tags: row.tags,
    author: toUserRef(row),
    status: effectiveStatus(row),
    counts,
    mindsChanged: counts.changesToA + counts.changesToB,
    endsAt: row.endsAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

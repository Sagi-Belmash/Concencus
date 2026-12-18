import { debates, debateTags, tags, type Db, type Tx } from '@consensus/db';
import { TAGS_DEFAULT_LIMIT, type TagsQuery, type TagsResponse } from '@consensus/shared';
import { and, desc, eq, inArray, ne, sql, type SQL } from 'drizzle-orm';

/** Code-point order, same in every lock-taking path (and the same as the mocks' sort). */
const byCodePoint = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Replace a debate's tags with `names` (already normalised + de-duplicated by `tagsSchema`).
 * Call inside the transaction that locked or inserted the debate (lock order: debates → tags).
 *
 * Concurrency: `on conflict do nothing` waits for another transaction inserting the same new
 * tag; the select is a new statement, so under READ COMMITTED it sees that row once committed.
 * Names are inserted in sorted order so two creates with [a, b] and [b, a] can't deadlock.
 */
export async function setDebateTags(tx: Tx, debateId: string, names: readonly string[]): Promise<void> {
  await tx.delete(debateTags).where(eq(debateTags.debateId, debateId));
  if (names.length === 0) return;

  const sorted = [...names].sort(byCodePoint);
  await tx
    .insert(tags)
    .values(sorted.map((name) => ({ name })))
    .onConflictDoNothing({ target: tags.name });
  const rows = await tx.select({ id: tags.id }).from(tags).where(inArray(tags.name, sorted));
  if (rows.length !== sorted.length) throw new Error('tags: some tag rows are missing after upsert');
  await tx.insert(debateTags).values(rows.map((r) => ({ debateId, tagId: r.id })));
}

/** `debates.id` has tag `name`. For the feed's `?tag=` (combines with any other filter). */
export function hasTag(name: string): SQL {
  return sql`exists (
    select 1 from ${debateTags} join ${tags} on ${tags.id} = ${debateTags.tagId}
    where ${debateTags.debateId} = ${debates.id} and ${tags.name} = ${name}
  )`;
}

/** LIKE pattern for "starts with q": escape the wildcards (`_` is a valid tag character). */
const prefixPattern = (q: string) => `${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

/**
 * GET /tags. Tags with their number of non-removed debates (tags with none are hidden),
 * most used first, then by name. With `q`: only tags starting with it (autocomplete).
 */
export async function listTags(db: Db | Tx, query: TagsQuery): Promise<TagsResponse> {
  const debateCount = sql<number>`count(*)::int`;
  const name = sql<string>`${tags.name}::text`;
  const items = await db
    .select({ name, debateCount })
    .from(tags)
    .innerJoin(debateTags, eq(debateTags.tagId, tags.id))
    .innerJoin(debates, eq(debates.id, debateTags.debateId))
    .where(and(ne(debates.status, 'removed'), query.q ? sql`${tags.name} like ${prefixPattern(query.q)}` : undefined))
    .groupBy(tags.id)
    .orderBy(desc(debateCount), sql`${tags.name}::text collate "C"`)
    .limit(query.limit ?? TAGS_DEFAULT_LIMIT);
  return { items };
}

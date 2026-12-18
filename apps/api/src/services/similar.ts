import { debates, type Db } from '@consensus/db';
import { SIMILARITY_THRESHOLD, type SimilarResponse } from '@consensus/shared';
import { and, eq, sql } from 'drizzle-orm';
import { countsColumns } from './debateGuard';
import { notBlockedWith } from './viewer';

/** At most this many "Join that one instead?" suggestions. */
const MAX_SIMILAR = 5;

/**
 * GET /debates/similar?title=: open debates whose title is similar > SIMILARITY_THRESHOLD (§2.8).
 * `title % $1` uses the GIN trigram index; the threshold is set for this transaction only.
 */
export async function findSimilar(db: Db, title: string, viewerId: string | null): Promise<SimilarResponse> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('pg_trgm.similarity_threshold', ${String(SIMILARITY_THRESHOLD)}, true)`);
    const similarity = sql<number>`similarity(${debates.title}, ${title})`;
    const rows = await tx
      .select({
        id: debates.id,
        title: debates.title,
        sideALabel: debates.sideALabel,
        sideBLabel: debates.sideBLabel,
        ...countsColumns,
        similarity,
      })
      .from(debates)
      .where(
        and(
          sql`${debates.title} % ${title}`,
          sql`${similarity} > ${SIMILARITY_THRESHOLD}`, // % is >=; the rule is strictly greater
          eq(debates.status, 'open'),
          sql`(${debates.endsAt} is null or ${debates.endsAt} > now())`,
          notBlockedWith(viewerId, debates.authorId),
        ),
      )
      .orderBy(sql`${similarity} desc`, debates.id)
      .limit(MAX_SIMILAR);

    return {
      items: rows.map(({ votesA, votesB, changesToA, changesToB, argumentCount, similarity: s, ...d }) => ({
        ...d,
        counts: { votesA, votesB, changesToA, changesToB, argumentCount },
        similarity: Number(s),
      })),
    };
  });
}

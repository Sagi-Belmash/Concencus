import { categories, debates, type Db } from '@consensus/db';
import type { FeedPage, FeedQuery, FeedSort } from '@consensus/shared';
import { and, eq, ne, sql } from 'drizzle-orm';
import { afterCursor, decodeCursor, keysetOrder, pageLimit, sortKeyText, toPage, type Keyset } from './cursor';
import { selectDebates, toSummary } from './debateView';
import { hasTag } from './tags';
import { notBlockedWith } from './viewer';

/** §2.15 feed sorts. `trending` reads hot_score, which C3's job refreshes every 5 min. */
const FEED_KEYSETS: Record<FeedSort, Keyset> = {
  trending: { expr: sql`${debates.hotScore}`, type: 'float8', dir: 'desc' },
  new: { expr: sql`${debates.createdAt}`, type: 'timestamptz', dir: 'desc' },
  top: { expr: sql`(${debates.votesA} + ${debates.votesB})`, type: 'int', dir: 'desc' },
};

/** GET /debates: every debate except removed ones, hiding authors blocked either way. */
export async function listFeed(db: Db, query: FeedQuery, viewerId: string | null): Promise<FeedPage> {
  const keyset = FEED_KEYSETS[query.sort];
  const limit = pageLimit(query.limit);
  const cursor = decodeCursor(query.cursor);

  const rows = await selectDebates(db, sortKeyText(keyset))
    .where(
      and(
        ne(debates.status, 'removed'),
        query.category ? eq(categories.slug, query.category) : undefined,
        query.tag ? hasTag(query.tag) : undefined,
        notBlockedWith(viewerId, debates.authorId),
        afterCursor(keyset, debates.id, cursor),
      ),
    )
    .orderBy(...keysetOrder(keyset, debates.id))
    .limit(limit + 1);

  return toPage(rows, limit, toSummary);
}

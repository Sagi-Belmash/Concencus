import type { DebateSummary } from '@consensus/shared';

/** The three orders of the results: as the feed holds them, youngest first, or most minds changed first. */
export type SearchOrder = 'trending' | 'new' | 'minds';

/** A card's whole text is searchable: the question, both answers, where it sits, its tags and its author. */
function haystack(debate: DebateSummary): string {
  return [debate.title, debate.sideALabel, debate.sideBLabel, debate.category?.name, debate.tags.join(' '), debate.author.displayName]
    .filter((text) => text)
    .join(' ')
    .toLowerCase();
}

/**
 * The debates the query finds. The query is split on whitespace and every word
 * must appear, so "two words" finds them apart; an empty query keeps everything.
 * Trending leaves the feed's own order; the others sort the hits.
 */
export function searchDebates(debates: DebateSummary[], query: string, order: SearchOrder): DebateSummary[] {
  const words = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((word) => word);
  const hits = debates.filter((debate) => {
    const hay = haystack(debate);
    return words.every((word) => hay.includes(word));
  });
  if (order === 'new') hits.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  if (order === 'minds') hits.sort((a, b) => b.mindsChanged - a.mindsChanged);
  return hits;
}

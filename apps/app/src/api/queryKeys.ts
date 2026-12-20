import type { ArgumentSort, FeedSort, Side } from '@consensus/shared';

export const qk = {
  categories: ['categories'] as const,
  feedAll: ['feed'] as const,
  feed: (sort: FeedSort, category: string | null, tag: string | null) => ['feed', sort, category, tag] as const,
  tags: (q: string) => ['tags', q] as const,
  debate: (id: string) => ['debate', id] as const,
  similar: (title: string) => ['similar', title] as const,
  argumentsAll: (debateId: string) => ['arguments', debateId] as const,
  arguments: (debateId: string, side: Side, sort: ArgumentSort) =>
    ['arguments', debateId, side, sort] as const,
  repliesAll: ['replies'] as const,
  replies: (argumentId: string) => ['replies', argumentId] as const,
  me: ['me'] as const,
  /** Mutation keys: live counts.updated is skipped while one of these is in flight. */
  voteMutation: (debateId: string) => ['vote', debateId] as const,
  mindChangeMutation: (debateId: string) => ['mindChange', debateId] as const,
  profile: (username: string) => ['profile', username] as const,
};

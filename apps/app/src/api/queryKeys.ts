import type { ArgumentSort, FeedSort, Side } from '@consensus/shared';

export const qk = {
  categories: ['categories'] as const,
  feedAll: ['feed'] as const,
  feed: (sort: FeedSort, category: string | null) => ['feed', sort, category] as const,
  debate: (id: string) => ['debate', id] as const,
  similar: (title: string) => ['similar', title] as const,
  argumentsAll: (debateId: string) => ['arguments', debateId] as const,
  arguments: (debateId: string, side: Side, sort: ArgumentSort) =>
    ['arguments', debateId, side, sort] as const,
  replies: (argumentId: string) => ['replies', argumentId] as const,
  me: ['me'] as const,
  profile: (username: string) => ['profile', username] as const,
};

import type { FeedSort } from '@consensus/shared';
import { useInfiniteQuery } from '@tanstack/react-query';
import { getFeed } from '../api/debates';
import { qk } from '../api/queryKeys';

export function useFeed(sort: FeedSort, category: string | null, tag: string | null) {
  return useInfiniteQuery({
    queryKey: qk.feed(sort, category, tag),
    queryFn: ({ pageParam }) => getFeed(sort, category, tag, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}

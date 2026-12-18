import type { ArgumentSort, Side } from '@consensus/shared';
import { useInfiniteQuery } from '@tanstack/react-query';
import { getArguments } from '../api/arguments';
import { qk } from '../api/queryKeys';

export function useArguments(debateId: string, side: Side, sort: ArgumentSort) {
  return useInfiniteQuery({
    queryKey: qk.arguments(debateId, side, sort),
    queryFn: ({ pageParam }) => getArguments(debateId, side, sort, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}

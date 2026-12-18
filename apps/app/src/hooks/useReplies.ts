import { useInfiniteQuery } from '@tanstack/react-query';
import { qk } from '../api/queryKeys';
import { getReplies } from '../api/replies';

export function useReplies(argumentId: string) {
  return useInfiniteQuery({
    queryKey: qk.replies(argumentId),
    queryFn: ({ pageParam }) => getReplies(argumentId, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: argumentId.length > 0,
  });
}

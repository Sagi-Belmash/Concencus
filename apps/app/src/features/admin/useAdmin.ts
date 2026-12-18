import type { AdminActionBody, ReportStatus } from '@consensus/shared';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getAdminActions, getReportQueue, postAdminAction } from './adminApi';

const adminKeys = {
  all: ['admin'] as const,
  reports: (status: ReportStatus) => ['admin', 'reports', status] as const,
  actions: ['admin', 'actions'] as const,
};

export function useReportQueue(status: ReportStatus) {
  return useInfiniteQuery({
    queryKey: adminKeys.reports(status),
    queryFn: ({ pageParam }) => getReportQueue(status, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}

export function useAdminActions() {
  return useInfiniteQuery({
    queryKey: adminKeys.actions,
    queryFn: ({ pageParam }) => getAdminActions(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}

/** No optimistic update: moderators should see what the server actually did. */
export function useAdminAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: AdminActionBody) => postAdminAction(body),
    onSettled: () => qc.invalidateQueries({ queryKey: adminKeys.all }),
  });
}

import type { DebateDetail, ServerEvent } from '@consensus/shared';
import type { QueryClient } from '@tanstack/react-query';
import { qk } from '../api/queryKeys';
import { patchPost } from '../features/debate/postCache';

function ownWriteInFlight(qc: QueryClient, debateId: string): boolean {
  const voting = qc.isMutating({ mutationKey: qk.voteMutation(debateId) });
  const changing = qc.isMutating({ mutationKey: qk.mindChangeMutation(debateId) });
  return voting + changing > 0;
}

/** Applies one live event from `/v1/ws` to the TanStack Query caches. */
export function applyEvent(qc: QueryClient, event: ServerEvent): void {
  if (event.type === 'pong') return;
  const key = qk.debate(event.debateId);

  switch (event.type) {
    case 'counts.updated': {
      // Our own vote / mind change is in flight: don't overwrite its optimistic counts.
      // Its onSuccess sets server counts and onSettled refetches, so nothing is lost.
      if (ownWriteInFlight(qc, event.debateId)) return;
      const { counts } = event;
      qc.setQueryData<DebateDetail>(key, (d) =>
        d ? { ...d, counts, mindsChanged: counts.changesToA + counts.changesToB } : d,
      );
      return;
    }
    case 'mind.changed':
      // Totals come in counts.updated; here only the credited post's badge count moves.
      patchPost(qc, event.debateId, event.creditedArgumentId, (a) => ({
        ...a,
        persuadedCount: Math.max(a.persuadedCount, event.creditedPersuadedCount),
      }));
      return;
    case 'argument.created':
      // Columns are sorted server-side and carry per-viewer flags: refetch rather than splice.
      // (A reply also changes its argument's reply count, so columns refetch for replies too.)
      void qc.invalidateQueries({ queryKey: qk.argumentsAll(event.debateId) });
      // A reply: refresh open threads. A thread screen may be rooted at any ancestor (continue
      // thread), so refresh every replies query; only mounted ones actually refetch.
      if (event.argument.parentId) void qc.invalidateQueries({ queryKey: qk.repliesAll });
      return;
    case 'debate.closed':
      qc.setQueryData<DebateDetail>(key, (d) => (d ? { ...d, status: 'closed', result: event.result } : d));
      void qc.invalidateQueries({ queryKey: key });
      return;
  }
}

import type { DebateDetail, ServerEvent } from '@consensus/shared';
import type { QueryClient } from '@tanstack/react-query';
import { qk } from '../api/queryKeys';
import { patchPost } from '../features/debate/postCache';

/** Applies one live event from `/v1/ws` to the TanStack Query caches. */
export function applyEvent(qc: QueryClient, event: ServerEvent): void {
  if (event.type === 'pong') return;
  const key = qk.debate(event.debateId);

  switch (event.type) {
    case 'counts.updated': {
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
      void qc.invalidateQueries({ queryKey: qk.argumentsAll(event.debateId) });
      return;
    case 'debate.closed':
      qc.setQueryData<DebateDetail>(key, (d) => (d ? { ...d, status: 'closed', result: event.result } : d));
      void qc.invalidateQueries({ queryKey: key });
      return;
  }
}

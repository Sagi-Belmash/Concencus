import { POLL_INTERVAL_MS } from '@consensus/shared';
import { useQuery } from '@tanstack/react-query';
import { getDebate } from '../api/debates';
import { qk } from '../api/queryKeys';
import { useRealtime } from './useRealtime';

/** Live source for the debate page: WebSocket updates, polling every 15 s while the socket is down. */
export function useDebate(id: string) {
  const { connected } = useRealtime(id);
  return useQuery({
    queryKey: qk.debate(id),
    queryFn: () => getDebate(id),
    enabled: id.length > 0,
    refetchInterval: connected ? false : POLL_INTERVAL_MS,
  });
}

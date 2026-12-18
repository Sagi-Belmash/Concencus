import { POLL_INTERVAL_MS } from '@consensus/shared';
import { useQuery } from '@tanstack/react-query';
import { getDebate } from '../api/debates';
import { qk } from '../api/queryKeys';

/** Live source for the debate page. Swap the polling for useRealtime(id) once C3 ships it. */
export function useDebate(id: string) {
  return useQuery({
    queryKey: qk.debate(id),
    queryFn: () => getDebate(id),
    enabled: id.length > 0,
    refetchInterval: POLL_INTERVAL_MS,
  });
}

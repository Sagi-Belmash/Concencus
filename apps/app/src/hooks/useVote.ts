import type { DebateDetail, Side } from '@consensus/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { qk } from '../api/queryKeys';
import { postStance } from '../api/votes';

type Vars = { side: Side; idempotencyKey: string };

export function useVote(debateId: string) {
  const qc = useQueryClient();
  const key = qk.debate(debateId);
  return useMutation({
    mutationKey: qk.voteMutation(debateId),
    mutationFn: ({ side, idempotencyKey }: Vars) => postStance(debateId, side, idempotencyKey),
    onMutate: async ({ side }) => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<DebateDetail>(key);
      if (prev) {
        qc.setQueryData<DebateDetail>(key, {
          ...prev,
          myStance: side,
          labelsLocked: true,
          counts: {
            ...prev.counts,
            votesA: prev.counts.votesA + (side === 'A' ? 1 : 0),
            votesB: prev.counts.votesB + (side === 'B' ? 1 : 0),
          },
        });
      }
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(key, ctx.prev);
    },
    onSuccess: (res) => {
      qc.setQueryData<DebateDetail>(key, (d) => (d ? { ...d, myStance: res.myStance, counts: res.counts } : d));
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: key });
      void qc.invalidateQueries({ queryKey: qk.feedAll });
      void qc.invalidateQueries({ queryKey: qk.me });
    },
  });
}

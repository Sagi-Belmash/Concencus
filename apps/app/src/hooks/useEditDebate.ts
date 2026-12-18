import type { PatchDebateBody } from '@consensus/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { patchDebate } from '../api/debates';
import { qk } from '../api/queryKeys';

export function useEditDebate(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: PatchDebateBody) => patchDebate(id, body),
    onSuccess: (debate) => {
      qc.setQueryData(qk.debate(id), debate);
      void qc.invalidateQueries({ queryKey: qk.debate(id) });
      void qc.invalidateQueries({ queryKey: qk.feedAll });
    },
  });
}
